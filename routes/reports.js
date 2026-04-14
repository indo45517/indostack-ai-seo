const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const { authenticate, requireBusiness } = require('../middleware/auth');
const Review = require('../models/Review');
const Report = require('../models/Report');
const Business = require('../models/Business');

router.use(authenticate);
router.use(requireBusiness);

// ==========================================
// GENERATE REPORT (JSON data)
// ==========================================
router.get('/generate', async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { type = 'monthly', from, to } = req.query;

    const now = new Date();
    let dateFrom, dateTo;

    if (from && to) {
      dateFrom = new Date(from);
      dateTo = new Date(to);
    } else if (type === 'weekly') {
      dateFrom = new Date(now);
      dateFrom.setDate(now.getDate() - 7);
      dateTo = now;
    } else {
      dateFrom = new Date(now);
      dateFrom.setDate(now.getDate() - 30);
      dateTo = now;
    }

    const reviews = await Review.find({
      businessId,
      createdAt: { $gte: dateFrom, $lte: dateTo }
    }).sort({ createdAt: -1 });

    const totalReviews = reviews.length;
    const filteredCount = reviews.filter(r => r.status === 'filtered').length;
    const publishedCount = reviews.filter(r =>
      ['ai_generated', 'copied', 'redirected_to_google'].includes(r.status)
    ).length;

    const avgRating = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

    const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach(r => { ratingDist[r.rating]++; });

    const dailyBreakdown = {};
    reviews.forEach(r => {
      const day = r.createdAt.toISOString().split('T')[0];
      if (!dailyBreakdown[day]) dailyBreakdown[day] = { count: 0, totalRating: 0 };
      dailyBreakdown[day].count++;
      dailyBreakdown[day].totalRating += r.rating;
    });

    const dailyData = Object.entries(dailyBreakdown).map(([date, data]) => ({
      date,
      count: data.count,
      avgRating: Math.round((data.totalRating / data.count) * 10) / 10
    }));

    const reportData = {
      type,
      dateRange: { from: dateFrom, to: dateTo },
      totalReviews,
      filteredCount,
      publishedCount,
      averageRating: Math.round(avgRating * 10) / 10,
      ratingDistribution: ratingDist,
      conversionRate: totalReviews > 0
        ? Math.round((publishedCount / totalReviews) * 100)
        : 0,
      dailyBreakdown: dailyData,
      negativeFeedback: reviews
        .filter(r => r.status === 'filtered' && r.feedbackText)
        .map(r => ({
          date: r.createdAt,
          rating: r.rating,
          feedback: r.feedbackText
        }))
    };

    const report = await Report.create({
      business: req.user.business._id,
      businessId,
      type,
      dateRange: { from: dateFrom, to: dateTo },
      data: {
        totalReviews,
        filteredCount,
        publishedCount,
        averageRating: reportData.averageRating
      }
    });

    res.json({ success: true, report: reportData, reportId: report._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// DOWNLOAD PDF REPORT
// ==========================================
router.get('/pdf', async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const business = await Business.findOne({ businessId });
    const { type = 'monthly', from, to } = req.query;

    const now = new Date();
    const dateFrom = from ? new Date(from) : new Date(new Date().setDate(now.getDate() - 30));
    const dateTo = to ? new Date(to) : new Date();

    const reviews = await Review.find({
      businessId,
      createdAt: { $gte: dateFrom, $lte: dateTo }
    });

    const totalReviews = reviews.length;
    const filteredCount = reviews.filter(r => r.status === 'filtered').length;
    const publishedCount = totalReviews - filteredCount;
    const avgRating = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

    const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach(r => { ratingDist[r.rating]++; });

    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    const safeName = (business.name || 'Business').replace(/[^a-zA-Z0-9 _-]/g, '');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition',
      `attachment; filename="${safeName}-report-${type}.pdf"`);

    doc.pipe(res);

    // ===== HEADER =====
    doc.rect(0, 0, 595, 100).fill('#1a1a2e');
    doc.fill('#ffffff')
      .fontSize(24)
      .text(business.name, 50, 30);
    doc.fontSize(12)
      .text(`${type.charAt(0).toUpperCase() + type.slice(1)} Review Report`, 50, 60);
    doc.fontSize(10)
      .text(`${dateFrom.toLocaleDateString()} — ${dateTo.toLocaleDateString()}`, 50, 78);

    doc.fill('#333333');
    let y = 130;

    // ===== OVERVIEW BOXES =====
    doc.fontSize(16).text('Overview', 50, y);
    y += 30;

    const boxWidth = 120;
    const boxes = [
      { label: 'Total Reviews', value: totalReviews.toString() },
      { label: 'Avg Rating', value: `${(Math.round(avgRating * 10) / 10)}/5` },
      { label: 'Published', value: publishedCount.toString() },
      { label: 'Filtered', value: filteredCount.toString() }
    ];

    boxes.forEach((box, i) => {
      const x = 50 + (i * (boxWidth + 15));
      doc.roundedRect(x, y, boxWidth, 60, 5).fill('#f5f5ff');
      doc.fill('#333')
        .fontSize(20)
        .text(box.value, x + 10, y + 10, { width: boxWidth - 20, align: 'center' });
      doc.fontSize(9)
        .fill('#666')
        .text(box.label, x + 10, y + 38, { width: boxWidth - 20, align: 'center' });
    });

    y += 90;

    // ===== RATING DISTRIBUTION =====
    doc.fill('#333').fontSize(16).text('Rating Distribution', 50, y);
    y += 25;

    const maxCount = Math.max(...Object.values(ratingDist), 1);
    for (let star = 5; star >= 1; star--) {
      const count = ratingDist[star];
      const barWidth = (count / maxCount) * 300;

      doc.fontSize(11).fill('#333').text(`${star} *`, 50, y + 2);
      doc.roundedRect(100, y, barWidth || 2, 16, 3)
        .fill(star >= 4 ? '#22c55e' : star === 3 ? '#f59e0b' : '#ef4444');
      doc.fill('#666').fontSize(10).text(`${count}`, 100 + barWidth + 8, y + 3);
      y += 24;
    }

    y += 20;

    // ===== NEGATIVE FEEDBACK =====
    const negativeFeedback = reviews.filter(r => r.status === 'filtered' && r.feedbackText);

    if (negativeFeedback.length > 0) {
      doc.fill('#333').fontSize(16).text('Customer Feedback (Internal)', 50, y);
      y += 25;

      negativeFeedback.slice(0, 8).forEach(r => {
        if (y > 700) {
          doc.addPage();
          y = 50;
        }

        doc.roundedRect(50, y, 495, 40, 5).fill('#FFF5F5');
        doc.fill('#333').fontSize(10)
          .text(`${r.rating} stars — ${r.createdAt.toLocaleDateString()}`, 60, y + 6);
        doc.fill('#555').fontSize(9)
          .text(r.feedbackText.substring(0, 120), 60, y + 22, { width: 470 });
        y += 48;
      });
    }

    // ===== FOOTER =====
    doc.fontSize(8).fill('#999')
      .text(
        `Generated on ${new Date().toLocaleString()} | Review Management System`,
        50, 770, { align: 'center', width: 495 }
      );

    doc.end();
  } catch (err) {
    console.error('PDF generation error:', err);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// ==========================================
// LIST PAST REPORTS
// ==========================================
router.get('/history', async (req, res) => {
  try {
    const reports = await Report.find({ businessId: req.user.businessId })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('type dateRange data createdAt');

    res.json({ reports });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
