const express = require('express');
const router = express.Router();
const { authenticate, canAccessBusiness } = require('../middleware/auth');
const Citation = require('../models/Citation');
const Business = require('../models/Business');

router.get('/:businessId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    const citations = await Citation.find({ businessId: req.params.businessId })
      .populate('createdBy', 'name')
      .sort({ platform: 1 });

    const total = citations.length;
    const completed = citations.filter(c => ['optimized', 'verified'].includes(c.status)).length;

    res.json({
      citations,
      progress: {
        total,
        completed,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0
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

    const citation = await Citation.create({
      business: business._id,
      businessId: req.params.businessId,
      ...req.body,
      createdBy: req.user._id
    });

    res.status(201).json({ success: true, citation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:businessId/citation/:citationId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Access denied' });
    const citation = await Citation.findByIdAndUpdate(req.params.citationId, req.body, { new: true });
    if (!citation) return res.status(404).json({ error: 'Citation not found' });
    res.json({ success: true, citation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:businessId/citation/:citationId', authenticate, canAccessBusiness, async (req, res) => {
  try {
    if (req.user.role === 'client') return res.status(403).json({ error: 'Access denied' });
    await Citation.findByIdAndDelete(req.params.citationId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
