const express = require('express');
const router = express.Router();
const { authenticate, canAccessBusiness } = require('../middleware/auth');
const SeoTask = require('../models/SeoTask');
const ActivityLog = require('../models/ActivityLog');
const Business = require('../models/Business');

// ==========================================
// GET ALL TASKS FOR A BUSINESS
// ==========================================
router.get('/:businessId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    const { businessId } = req.params;
    const { category, status } = req.query;

    const filter = { businessId };
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (req.user.role === 'client') filter.visibleToClient = true;

    const tasks = await SeoTask.find(filter)
      .populate('assignedTo', 'name email')
      .sort({ category: 1, sortOrder: 1, createdAt: 1 });

    const grouped = {};
    tasks.forEach(task => {
      if (!grouped[task.category]) grouped[task.category] = [];
      grouped[task.category].push(task);
    });

    const total = tasks.length;
    const done = tasks.filter(t => t.status === 'done').length;
    const inProgress = tasks.filter(t => t.status === 'in_progress').length;
    const pending = tasks.filter(t => t.status === 'pending').length;

    res.json({
      tasks: grouped,
      allTasks: tasks,
      progress: {
        total, done, inProgress, pending,
        percentage: total > 0 ? Math.round((done / total) * 100) : 0
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// GET PROGRESS SUMMARY
// ==========================================
router.get('/:businessId/summary', authenticate, canAccessBusiness, async (req, res) => {
  try {
    const { businessId } = req.params;
    const categories = ['onboarding', 'gbp', 'website', 'citations', 'backlinks', 'content', 'technical', 'social', 'review', 'reporting'];
    const labels = {
      onboarding: 'Onboarding', gbp: 'Google Business Profile', website: 'Website SEO',
      citations: 'Local Listings', backlinks: 'Backlinks', content: 'Content',
      technical: 'Technical SEO', social: 'Social Media', review: 'Reviews', reporting: 'Reporting'
    };

    const summary = [];
    for (const cat of categories) {
      const total = await SeoTask.countDocuments({ businessId, category: cat });
      const done = await SeoTask.countDocuments({ businessId, category: cat, status: 'done' });
      if (total > 0) summary.push({ category: cat, label: labels[cat], total, done, percentage: Math.round((done / total) * 100) });
    }

    const overallTotal = summary.reduce((s, c) => s + c.total, 0);
    const overallDone = summary.reduce((s, c) => s + c.done, 0);

    res.json({
      categories: summary,
      overall: {
        total: overallTotal, done: overallDone,
        percentage: overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// CREATE TASK
// ==========================================
router.post('/:businessId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Clients cannot create tasks' });

    const { businessId } = req.params;
    const business = await Business.findOne({ businessId });
    if (!business) return res.status(404).json({ error: 'Business not found' });

    const task = await SeoTask.create({
      business: business._id,
      businessId,
      ...req.body,
      assignedTo: req.body.assignedTo || req.user._id
    });

    await ActivityLog.create({
      business: business._id, businessId,
      user: req.user._id, action: 'task_created', category: 'task',
      details: `Created task: ${task.taskName} in ${task.category}`,
      ipAddress: req.ip
    });

    res.status(201).json({ success: true, task });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// UPDATE TASK
// ==========================================
router.put('/:businessId/task/:taskId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Clients cannot update tasks' });

    const updates = { ...req.body };
    if (updates.status === 'in_progress' && !updates.startedAt) updates.startedAt = new Date();
    if (updates.status === 'done' && !updates.completedAt) updates.completedAt = new Date();

    const task = await SeoTask.findByIdAndUpdate(req.params.taskId, updates, { new: true })
      .populate('assignedTo', 'name email');
    if (!task) return res.status(404).json({ error: 'Task not found' });

    await ActivityLog.create({
      business: task.business, businessId: task.businessId,
      user: req.user._id, action: 'task_updated', category: 'task',
      details: `Updated "${task.taskName}" → ${updates.status || 'modified'}`,
      ipAddress: req.ip
    });

    res.json({ success: true, task });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// BULK UPDATE
// ==========================================
router.put('/:businessId/bulk-update', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Clients cannot update tasks' });

    const { taskIds, status } = req.body;
    const updates = { status };
    if (status === 'done') updates.completedAt = new Date();
    if (status === 'in_progress') updates.startedAt = new Date();

    await SeoTask.updateMany({ _id: { $in: taskIds } }, { $set: updates });
    res.json({ success: true, updated: taskIds.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// DELETE TASK
// ==========================================
router.delete('/:businessId/task/:taskId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Clients cannot delete tasks' });
    await SeoTask.findByIdAndDelete(req.params.taskId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// SEED DEFAULT CHECKLIST
// ==========================================
router.post('/:businessId/seed-checklist', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Clients cannot seed checklists' });

    const { businessId } = req.params;
    const business = await Business.findOne({ businessId });
    if (!business) return res.status(404).json({ error: 'Business not found' });

    const existingCount = await SeoTask.countDocuments({ businessId });
    if (existingCount > 0) {
      return res.status(400).json({ error: 'Checklist already exists. Delete existing tasks first.' });
    }

    const { getDefaultChecklist } = require('../templates/seoChecklists');
    const checklist = getDefaultChecklist(business._id, businessId, req.user._id);
    await SeoTask.insertMany(checklist);

    res.json({ success: true, message: `Seeded ${checklist.length} tasks for ${business.name}`, count: checklist.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
