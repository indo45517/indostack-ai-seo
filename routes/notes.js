const express = require('express');
const router = express.Router();
const { authenticate, canAccessBusiness } = require('../middleware/auth');
const Note = require('../models/Note');
const Business = require('../models/Business');

router.get('/:businessId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    const filter = { businessId: req.params.businessId };
    if (req.user.role === 'client') filter.visibleToClient = true;

    const notes = await Note.find(filter)
      .populate('createdBy', 'name role')
      .sort({ isPinned: -1, createdAt: -1 });

    res.json({ notes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:businessId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    const business = await Business.findOne({ businessId: req.params.businessId });
    if (!business) return res.status(404).json({ error: 'Business not found' });

    const note = await Note.create({
      business: business._id,
      businessId: req.params.businessId,
      content: req.body.content,
      type: req.body.type || 'general',
      visibleToClient: req.body.visibleToClient !== false,
      createdBy: req.user._id,
      isPinned: req.body.isPinned || false
    });

    await note.populate('createdBy', 'name role');
    res.status(201).json({ success: true, note });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:businessId/note/:noteId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Access denied' });
    const note = await Note.findByIdAndUpdate(req.params.noteId, req.body, { new: true })
      .populate('createdBy', 'name role');
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ success: true, note });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:businessId/note/:noteId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    const note = await Note.findById(req.params.noteId);
    if (!note) return res.status(404).json({ error: 'Note not found' });

    if (note.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'super_admin') {
      return res.status(403).json({ error: 'Cannot delete this note' });
    }

    await Note.findByIdAndDelete(req.params.noteId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
