const express = require('express');
const router = express.Router();
const { authenticate, adminOnly, adminOrManager } = require('../middleware/auth');
const User = require('../models/User');
const Business = require('../models/Business');
const ActivityLog = require('../models/ActivityLog');

// ==========================================
// LIST ALL BUSINESSES (admin + manager)
// ==========================================
router.get('/businesses', authenticate, adminOrManager, async (req, res) => {
  try {
    const { search, isActive } = req.query;
    const filter = {};
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: escaped, $options: 'i' };
    }

    const businesses = await Business.find(filter)
      .populate('assignedManager', 'name email')
      .populate('clientUser', 'name email')
      .sort({ createdAt: -1 });

    res.json({ businesses, total: businesses.length });
  } catch (err) {
    console.error('List businesses error:', err);
    res.status(500).json({ error: 'Failed to retrieve businesses.' });
  }
});

// ==========================================
// LIST ALL USERS (admin only)
// ==========================================
router.get('/users', authenticate, adminOnly, async (req, res) => {
  try {
    const users = await User.find()
      .populate('business', 'name businessId')
      .sort({ createdAt: -1 });
    res.json({ users, total: users.length });
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Failed to retrieve users.' });
  }
});

// ==========================================
// UPDATE USER ROLE (admin only)
// ==========================================
router.put('/users/:userId/role', authenticate, adminOnly, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['super_admin', 'seo_manager', 'client'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    const user = await User.findByIdAndUpdate(req.params.userId, { role }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    console.error('Update role error:', err);
    res.status(500).json({ error: 'Failed to update role.' });
  }
});

// ==========================================
// ASSIGN MANAGER TO BUSINESS
// ==========================================
router.put('/businesses/:businessId/assign-manager', authenticate, adminOnly, async (req, res) => {
  try {
    const { managerId } = req.body;
    const business = await Business.findOneAndUpdate(
      { businessId: req.params.businessId },
      { assignedManager: managerId },
      { new: true }
    ).populate('assignedManager', 'name email');

    if (!business) return res.status(404).json({ error: 'Business not found' });

    // Add to manager's assignedBusinesses
    if (managerId) {
      await User.findByIdAndUpdate(managerId, {
        $addToSet: { assignedBusinesses: business._id }
      });
    }

    res.json({ success: true, business });
  } catch (err) {
    console.error('Assign manager error:', err);
    res.status(500).json({ error: 'Failed to assign manager.' });
  }
});

// ==========================================
// DEACTIVATE USER
// ==========================================
router.patch('/users/:userId/deactivate', authenticate, adminOnly, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.userId, { isActive: false }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) {
    console.error('Deactivate user error:', err);
    res.status(500).json({ error: 'Failed to deactivate user.' });
  }
});

// ==========================================
// ACTIVITY LOG
// ==========================================
router.get('/activity', authenticate, adminOrManager, async (req, res) => {
  try {
    const { businessId, limit = 50 } = req.query;
    const filter = {};
    if (businessId) filter.businessId = businessId;

    const logs = await ActivityLog.find(filter)
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({ logs });
  } catch (err) {
    console.error('Activity log error:', err);
    res.status(500).json({ error: 'Failed to retrieve activity log.' });
  }
});

module.exports = router;
