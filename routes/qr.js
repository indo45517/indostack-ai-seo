const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const Business = require('../models/Business');
const { generateQRPdf } = require('../utils/generatePdf');

// Generate QR code image
router.get('/:businessId', async (req, res) => {
  try {
    const business = await Business.findOne({
      businessId: req.params.businessId,
      isActive: true
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    const ratingParam = req.query.rating ? `?rating=${parseInt(req.query.rating, 10)}` : '';
    const reviewUrl = `${process.env.BASE_URL}/review/${business.businessId}${ratingParam}`;

    const qrBuffer = await QRCode.toBuffer(reviewUrl, {
      width: 400,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'H'
    });

    res.type('png').send(qrBuffer);
  } catch (err) {
    res.status(500).json({ error: 'QR generation failed' });
  }
});

// Generate printable card with QR
router.get('/:businessId/card', async (req, res) => {
  try {
    const business = await Business.findOne({
      businessId: req.params.businessId,
      isActive: true
    });

    if (!business) return res.status(404).send('Not found');

    const ratingParam2 = req.query.rating ? `?rating=${parseInt(req.query.rating, 10)}` : '';
    const reviewUrl = `${process.env.BASE_URL}/review/${business.businessId}${ratingParam2}`;
    const qrDataUrl = await QRCode.toDataURL(reviewUrl, {
      width: 200,
      margin: 1,
      errorCorrectionLevel: 'H'
    });

    // Sanitize business name for safe HTML output
    const safeName = business.name
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const safeColor = /^#[0-9A-Fa-f]{3,6}$/.test(business.primaryColor)
      ? business.primaryColor
      : '#4F46E5';

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            display: flex; justify-content: center; 
            align-items: center; min-height: 100vh;
            background: #f5f5f5; font-family: system-ui;
          }
          .card {
            background: white; padding: 40px;
            border-radius: 20px; text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
            max-width: 320px;
          }
          .card h2 { color: #1a1a2e; margin-bottom: 4px; font-size: 20px; }
          .card .sub { color: #888; font-size: 14px; margin-bottom: 20px; }
          .card img { margin: 10px 0 20px; }
          .card .scan { 
            background: ${safeColor}; 
            color: white;
            padding: 10px 24px; border-radius: 8px; 
            font-weight: 600; font-size: 14px;
            display: inline-block;
          }
          .card .tiny { color: #aaa; font-size: 11px; margin-top: 12px; }
          @media print {
            body { background: white; }
            .card { box-shadow: none; border: 1px solid #ddd; }
          }
        </style>
      </head>
      <body>
        <div class="card">
          ${business.logo ? `<img src="${business.logo}" height="50" style="margin-bottom:10px" alt="Logo">` : ''}
          <h2>${safeName}</h2>
          <p class="sub">We&apos;d love your feedback!</p>
          <img src="${qrDataUrl}" alt="QR Code" width="180" />
          <div class="scan">&#128241; Scan to Review</div>
          <p class="tiny">Point your phone camera at the code</p>
        </div>
      </body>
      </html>
    `);
  } catch (err) {
    res.status(500).send('Error');
  }
});

// ==========================================
// Generate downloadable PDF with QR code
// ==========================================
router.get('/:businessId/pdf', async (req, res) => {
  try {
    const business = await Business.findOne({
      businessId: req.params.businessId,
      isActive: true
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
    const pdfBuffer = await generateQRPdf(business, baseUrl);

    const safeName = business.name.replace(/[^a-z0-9]/gi, '-').toLowerCase();

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${safeName}-review-qr.pdf"`,
      'Content-Length': pdfBuffer.length
    });

    res.send(pdfBuffer);
  } catch (err) {
    console.error('PDF generation error:', err.message);
    res.status(500).json({ error: 'PDF generation failed' });
  }
});

module.exports = router;
