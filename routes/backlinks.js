const express = require('express');
const router = express.Router();
const { authenticate, canAccessBusiness } = require('../middleware/auth');
const Backlink = require('../models/Backlink');
const Business = require('../models/Business');

router.get('/:businessId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    const backlinks = await Backlink.find({ businessId: req.params.businessId })
      .populate('builtBy', 'name')
      .sort({ createdAt: -1 });

    const total = backlinks.length;
    const live = backlinks.filter(b => b.status === 'live').length;
    const doFollow = backlinks.filter(b => b.isDoFollow && b.status === 'live').length;

    res.json({
      backlinks,
      stats: {
        total, live, doFollow,
        avgDA: total > 0
          ? Math.round(backlinks.reduce((s, b) => s + (b.domainAuthority || 0), 0) / total)
          : 0
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:businessId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Access denied' });

    const business = await Business.findOne({ businessId: req.params.businessId });
    if (!business) return res.status(404).json({ error: 'Business not found' });

    const backlink = await Backlink.create({
      business: business._id,
      businessId: req.params.businessId,
      ...req.body,
      builtBy: req.user._id
    });

    res.status(201).json({ success: true, backlink });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:businessId/backlink/:backlinkId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Access denied' });
    const backlink = await Backlink.findByIdAndUpdate(req.params.backlinkId, req.body, { new: true });
    if (!backlink) return res.status(404).json({ error: 'Backlink not found' });
    res.json({ success: true, backlink });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:businessId/backlink/:backlinkId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Access denied' });
    await Backlink.findByIdAndDelete(req.params.backlinkId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
