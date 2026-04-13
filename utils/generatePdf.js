'use strict';

const puppeteer = require('puppeteer');
const QRCode = require('qrcode');

// ─────────────────────────────────────────────────────────────
// Industry-specific visual configs
// ─────────────────────────────────────────────────────────────
const INDUSTRY_CONFIGS = {
  restaurant: {
    headerGrad: 'linear-gradient(150deg, #7f1d1d 0%, #b91c1c 45%, #c2410c 100%)',
    accentColor: '#b91c1c',
    lightBg: '#FFF8F0',
    borderColor: '#F59E0B',
    textColor: '#7f1d1d',
    emoji: '🍽️',
    badge: 'RESTAURANT',
    tagline: "We'd love to hear about your dining experience",
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Takes less than 2 minutes — and means the world to us',
    footerEmoji: '🍷',
    strips: ['🍴', '🥘', '🍷', '🧁'],
    patternColor: 'rgba(255,255,255,0.04)',
  },
  hotel: {
    headerGrad: 'linear-gradient(150deg, #0f172a 0%, #1e3a5f 55%, #1e40af 100%)',
    accentColor: '#1e3a5f',
    lightBg: '#EFF6FF',
    borderColor: '#c9a84c',
    textColor: '#0f172a',
    emoji: '🏨',
    badge: 'HOTEL & HOSPITALITY',
    tagline: 'Thank you for your stay — share your experience',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Your review helps future guests make the right choice',
    footerEmoji: '🗝️',
    strips: ['🛎️', '🛏️', '☕', '🏊'],
    patternColor: 'rgba(201,168,76,0.05)',
  },
  salon: {
    headerGrad: 'linear-gradient(150deg, #831843 0%, #9d174d 45%, #7c2d92 100%)',
    accentColor: '#9d174d',
    lightBg: '#FDF2F8',
    borderColor: '#EC4899',
    textColor: '#831843',
    emoji: '✂️',
    badge: 'BEAUTY & SALON',
    tagline: 'Share your beauty experience with the world',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Your review helps others discover us',
    footerEmoji: '💅',
    strips: ['💆', '💇', '✨', '🌸'],
    patternColor: 'rgba(236,72,153,0.05)',
  },
  clinic: {
    headerGrad: 'linear-gradient(150deg, #0c4a6e 0%, #0369a1 55%, #0891b2 100%)',
    accentColor: '#0369a1',
    lightBg: '#F0F9FF',
    borderColor: '#0369a1',
    textColor: '#0c4a6e',
    emoji: '⚕️',
    badge: 'HEALTHCARE',
    tagline: 'Thank you for trusting us with your care',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Your experience helps others choose the right care',
    footerEmoji: '🩺',
    strips: ['🏥', '💊', '🩻', '✅'],
    patternColor: 'rgba(8,145,178,0.04)',
  },
  retail: {
    headerGrad: 'linear-gradient(150deg, #134e4a 0%, #0f766e 50%, #f97316 100%)',
    accentColor: '#0f766e',
    lightBg: '#F0FDFA',
    borderColor: '#F97316',
    textColor: '#134e4a',
    emoji: '🛍️',
    badge: 'RETAIL & SHOPPING',
    tagline: 'Share your shopping experience with others',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Your review helps shoppers like you',
    footerEmoji: '🎁',
    strips: ['💳', '🛒', '🎀', '⭐'],
    patternColor: 'rgba(249,115,22,0.04)',
  },
  ca: {
    headerGrad: 'linear-gradient(150deg, #1a2e1a 0%, #15803d 50%, #166534 100%)',
    accentColor: '#166534',
    lightBg: '#F0FDF4',
    borderColor: '#c9a84c',
    textColor: '#14532d',
    emoji: '📊',
    badge: 'CHARTERED ACCOUNTANT',
    tagline: 'Thank you for trusting us with your finances',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Your review helps others find trusted financial guidance',
    footerEmoji: '💼',
    strips: ['📈', '💰', '🧾', '✅'],
    patternColor: 'rgba(201,168,76,0.05)',
  },
  gym: {
    headerGrad: 'linear-gradient(150deg, #111827 0%, #1d4ed8 60%, #0891b2 100%)',
    accentColor: '#1d4ed8',
    lightBg: '#EFF6FF',
    borderColor: '#22D3EE',
    textColor: '#111827',
    emoji: '🏋️',
    badge: 'GYM & FITNESS',
    tagline: 'Share your fitness journey with the world',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Motivate others to start their fitness journey',
    footerEmoji: '⚡',
    strips: ['💪', '🏃', '🥊', '🎯'],
    patternColor: 'rgba(34,211,238,0.04)',
  },
  education: {
    headerGrad: 'linear-gradient(150deg, #1e3a8a 0%, #1d4ed8 55%, #4f46e5 100%)',
    accentColor: '#1d4ed8',
    lightBg: '#EFF6FF',
    borderColor: '#FBBF24',
    textColor: '#1e3a8a',
    emoji: '📚',
    badge: 'EDUCATION',
    tagline: 'Share your learning experience with others',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Your review helps students find the right place',
    footerEmoji: '🎓',
    strips: ['📖', '✏️', '🏆', '💡'],
    patternColor: 'rgba(251,191,36,0.04)',
  },
  service: {
    headerGrad: 'linear-gradient(150deg, #1c1917 0%, #44403c 50%, #78350f 100%)',
    accentColor: '#78350f',
    lightBg: '#FAFAF9',
    borderColor: '#F59E0B',
    textColor: '#1c1917',
    emoji: '🔧',
    badge: 'SERVICE BUSINESS',
    tagline: 'Thank you for choosing us — share your experience',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Your review helps us grow and serve you better',
    footerEmoji: '⭐',
    strips: ['🛠️', '💼', '🤝', '✅'],
    patternColor: 'rgba(245,158,11,0.04)',
  },
  other: {
    headerGrad: 'linear-gradient(150deg, #3730a3 0%, #4f46e5 50%, #7c3aed 100%)',
    accentColor: '#4f46e5',
    lightBg: '#F5F3FF',
    borderColor: '#7C3AED',
    textColor: '#3730a3',
    emoji: '⭐',
    badge: 'BUSINESS',
    tagline: 'We value your feedback — share your experience',
    footerText: 'Scan · Copy Review · Post on Google',
    footerSub: 'Your review means the world to us',
    footerEmoji: '🙌',
    strips: ['⭐', '✨', '👍', '🎉'],
    patternColor: 'rgba(124,58,237,0.04)',
  },
};

const DEFAULT_CONFIG = INDUSTRY_CONFIGS.other;

function getConfig(industryKey) {
  return INDUSTRY_CONFIGS[industryKey] || DEFAULT_CONFIG;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─────────────────────────────────────────────────────────────
// HTML template builder
// ─────────────────────────────────────────────────────────────
function buildHtml(business, qrDataUrl) {
  const c = getConfig(business.industry);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 0; size: 148mm 210mm; }
    * { margin: 0; padding: 0; box-sizing: border-box; }

    html, body {
      width: 148mm;
      height: 210mm;
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif;
      background: ${c.lightBg};
      overflow: hidden;
    }

    .wrapper {
      width: 148mm;
      height: 210mm;
      display: flex;
      flex-direction: column;
    }

    /* ── HEADER ── */
    .header {
      background: ${c.headerGrad};
      padding: 26px 22px 22px;
      text-align: center;
      position: relative;
      overflow: hidden;
      flex-shrink: 0;
    }

    /* Decorative circles */
    .hc { position: absolute; border-radius: 50%; background: rgba(255,255,255,0.06); }
    .hc1 { width: 200px; height: 200px; top: -100px; right: -50px; }
    .hc2 { width: 110px; height: 110px; bottom: -55px; left: -25px; }
    .hc3 { width: 65px;  height: 65px;  top: 12px;    left: 12px;   background: rgba(255,255,255,0.04); }
    .hc4 { width: 40px;  height: 40px;  bottom: 14px; right: 70px;  background: rgba(255,255,255,0.07); }

    .h-emoji {
      font-size: 42px;
      line-height: 1;
      margin-bottom: 10px;
      display: block;
      position: relative;
      z-index: 1;
      filter: drop-shadow(0 3px 10px rgba(0,0,0,0.3));
    }

    .biz-name {
      font-size: 23px;
      font-weight: 900;
      color: #fff;
      letter-spacing: -0.4px;
      line-height: 1.15;
      text-shadow: 0 2px 12px rgba(0,0,0,0.25);
      position: relative;
      z-index: 1;
      margin-bottom: 9px;
      word-break: break-word;
    }

    .industry-pill {
      display: inline-block;
      background: rgba(255,255,255,0.16);
      border: 1px solid rgba(255,255,255,0.28);
      color: rgba(255,255,255,0.92);
      padding: 3px 13px;
      border-radius: 20px;
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.8px;
      margin-bottom: 11px;
      position: relative;
      z-index: 1;
    }

    .tagline {
      font-size: 12px;
      color: rgba(255,255,255,0.80);
      line-height: 1.55;
      position: relative;
      z-index: 1;
    }

    /* ── EMOJI STRIP ── */
    .emoji-strip {
      background: ${c.accentColor};
      padding: 7px 0;
      display: flex;
      justify-content: center;
      gap: 22px;
      font-size: 17px;
      flex-shrink: 0;
      position: relative;
      overflow: hidden;
    }
    .emoji-strip::before {
      content: '';
      position: absolute;
      inset: 0;
      background: repeating-linear-gradient(
        90deg,
        ${c.patternColor} 0px,
        ${c.patternColor} 1px,
        transparent 1px,
        transparent 24px
      );
    }
    .emoji-strip span { position: relative; z-index: 1; }

    /* ── QR SECTION ── */
    .qr-section {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 18px 20px 12px;
      position: relative;
    }

    /* Subtle dot background */
    .qr-section::before {
      content: '';
      position: absolute;
      inset: 0;
      background-image: radial-gradient(${c.borderColor}22 1.5px, transparent 1.5px);
      background-size: 18px 18px;
    }

    .qr-frame {
      background: #ffffff;
      border-radius: 16px;
      padding: 15px;
      box-shadow:
        0 0 0 3.5px ${c.borderColor},
        0 12px 40px rgba(0,0,0,0.13),
        0 2px 8px rgba(0,0,0,0.06);
      display: inline-block;
      position: relative;
      z-index: 1;
    }

    .qr-frame img { display: block; border-radius: 4px; }

    /* Corner accents on the QR frame */
    .qc {
      position: absolute;
      width: 16px; height: 16px;
      border-color: ${c.borderColor};
      border-style: solid;
    }
    .qc-tl { top: -2px;    left: -2px;   border-width: 4px 0 0 4px; border-radius: 5px 0 0 0; }
    .qc-tr { top: -2px;    right: -2px;  border-width: 4px 4px 0 0; border-radius: 0 5px 0 0; }
    .qc-bl { bottom: -2px; left: -2px;   border-width: 0 0 4px 4px; border-radius: 0 0 0 5px; }
    .qc-br { bottom: -2px; right: -2px;  border-width: 0 4px 4px 0; border-radius: 0 0 5px 0; }

    .scan-tip {
      margin-top: 15px;
      text-align: center;
      position: relative;
      z-index: 1;
    }

    .scan-tip-main {
      font-size: 13px;
      font-weight: 700;
      color: ${c.textColor};
      letter-spacing: 0.2px;
    }

    .scan-tip-sub {
      font-size: 10.5px;
      color: #9ca3af;
      margin-top: 4px;
      line-height: 1.4;
    }

    /* ── DIVIDER ── */
    .divider {
      height: 2.5px;
      background: linear-gradient(90deg, transparent 0%, ${c.borderColor} 30%, ${c.accentColor} 70%, transparent 100%);
      flex-shrink: 0;
    }

    /* ── FOOTER ── */
    .footer {
      background: ${c.headerGrad};
      padding: 13px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: relative;
      overflow: hidden;
      flex-shrink: 0;
      gap: 10px;
    }

    .footer-circle-1 {
      position: absolute;
      width: 90px; height: 90px;
      border-radius: 50%;
      background: rgba(255,255,255,0.06);
      top: -45px; right: 80px;
    }
    .footer-circle-2 {
      position: absolute;
      width: 50px; height: 50px;
      border-radius: 50%;
      background: rgba(255,255,255,0.05);
      bottom: -20px; left: 100px;
    }

    .footer-text {
      font-size: 11.5px;
      font-weight: 700;
      color: rgba(255,255,255,0.95);
      letter-spacing: 0.2px;
      position: relative;
      z-index: 1;
    }

    .footer-sub {
      font-size: 9.5px;
      color: rgba(255,255,255,0.58);
      margin-top: 3px;
      line-height: 1.4;
      position: relative;
      z-index: 1;
    }

    .footer-emoji {
      font-size: 28px;
      position: relative;
      z-index: 1;
      filter: drop-shadow(0 2px 6px rgba(0,0,0,0.3));
      flex-shrink: 0;
    }
  </style>
</head>
<body>
  <div class="wrapper">

    <!-- HEADER -->
    <div class="header">
      <div class="hc hc1"></div>
      <div class="hc hc2"></div>
      <div class="hc hc3"></div>
      <div class="hc hc4"></div>
      <span class="h-emoji">${c.emoji}</span>
      <div class="biz-name">${escapeHtml(business.name)}</div>
      <div class="industry-pill">${escapeHtml(c.badge)}</div>
      <div class="tagline">${escapeHtml(c.tagline)}</div>
    </div>

    <!-- EMOJI STRIP -->
    <div class="emoji-strip">
      ${c.strips.map(em => `<span>${em}</span>`).join('')}
    </div>

    <!-- QR CODE -->
    <div class="qr-section">
      <div class="qr-frame">
        <div class="qc qc-tl"></div>
        <div class="qc qc-tr"></div>
        <div class="qc qc-bl"></div>
        <div class="qc qc-br"></div>
        <img src="${qrDataUrl}" width="172" height="172" alt="QR Code" />
      </div>
      <div class="scan-tip">
        <div class="scan-tip-main">&#128241; Point your phone camera at the code</div>
        <div class="scan-tip-sub">You'll be guided to leave a Google Review</div>
      </div>
    </div>

    <!-- DIVIDER -->
    <div class="divider"></div>

    <!-- FOOTER -->
    <div class="footer">
      <div class="footer-circle-1"></div>
      <div class="footer-circle-2"></div>
      <div>
        <div class="footer-text">${escapeHtml(c.footerText)}</div>
        <div class="footer-sub">${escapeHtml(c.footerSub)}</div>
      </div>
      <div class="footer-emoji">${c.footerEmoji}</div>
    </div>

  </div>
</body>
</html>`;
}

// ─────────────────────────────────────────────────────────────
// Main export: generate PDF buffer
// ─────────────────────────────────────────────────────────────
async function generateQRPdf(business, baseUrl) {
  const reviewUrl = `${baseUrl}/review/${business.businessId}`;

  const qrDataUrl = await QRCode.toDataURL(reviewUrl, {
    width: 344,
    margin: 1,
    errorCorrectionLevel: 'H',
    color: { dark: '#000000', light: '#FFFFFF' },
  });

  const html = buildHtml(business, qrDataUrl);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'domcontentloaded' });

    const pdfBuffer = await page.pdf({
      width: '148mm',
      height: '210mm',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    return pdfBuffer;
  } finally {
    await browser.close();
  }
}

module.exports = { generateQRPdf };
