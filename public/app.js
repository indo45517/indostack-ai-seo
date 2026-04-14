(function () {
  'use strict';

  // ===== Extract business ID from URL =====
  // URL: /review/abc123 → businessId = "abc123"
  const pathParts = window.location.pathname.split('/');
  const businessId = pathParts[pathParts.length - 1];

  // ===== State =====
  let rating = 0;
  let businessConfig = null;
  let currentReview = '';
  let reviewLogId = null; // Tracks the Review document ID for status updates

  // ===== DOM =====
  const $ = (id) => document.getElementById(id);

  const screens = {
    loading: $('screen-loading'),
    error: $('screen-error'),
    rating: $('screen-rating'),
    negative: $('screen-negative'),
    positive: $('screen-positive')
  };

  const stars = document.querySelectorAll('.star');

  const ratingLabels = {
    1: '\uD83D\uDE1E Poor',
    2: '\uD83D\uDE10 Fair',
    3: '\uD83D\uDE42 Good',
    4: '\uD83D\uDE0A Great',
    5: '\uD83E\uDD29 Amazing!'
  };

  // ===== Read optional ?rating= from URL =====
  const urlParams = new URLSearchParams(window.location.search);
  const urlRating = parseInt(urlParams.get('rating'), 10);

  // ===== INIT: Fetch business config =====
  async function init() {
    if (!businessId || businessId === 'review') {
      $('error-message').textContent = 'Invalid review link.';
      showScreen('error');
      return;
    }

    try {
      const res = await fetch(`/api/business/${encodeURIComponent(businessId)}`);
      if (!res.ok) throw new Error('Not found');

      businessConfig = await res.json();

      // Apply business branding
      $('biz-name').textContent = businessConfig.name;
      document.title = `Review - ${businessConfig.name}`;

      // Set primary color (validate hex color)
      const color = businessConfig.primaryColor;
      if (color && /^#[0-9A-Fa-f]{3,6}$/.test(color)) {
        document.documentElement.style.setProperty('--primary', color);
      }

      // Logo
      if (businessConfig.logo) {
        $('biz-logo').src = businessConfig.logo;
        $('biz-logo-wrap').style.display = 'block';
      }

      // Pre-select rating from URL if provided
      if (urlRating >= 1 && urlRating <= 5) {
        rating = urlRating;
        updateStars();
        $('btn-next').disabled = false;
      }

      showScreen('rating');
    } catch (err) {
      $('error-message').textContent = 'This review page was not found.';
      showScreen('error');
    }
  }

  // ===== Show screen =====
  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
  }

  // ===== Star Rating =====
  stars.forEach(star => {
    // Touch/click
    star.addEventListener('click', () => {
      rating = parseInt(star.dataset.r, 10);
      updateStars();
      $('btn-next').disabled = false;

      // Haptic
      if (navigator.vibrate) navigator.vibrate(30);
    });

    // Hover (desktop)
    star.addEventListener('mouseenter', () => {
      const hoverR = parseInt(star.dataset.r, 10);
      stars.forEach(s => {
        const r = parseInt(s.dataset.r, 10);
        s.classList.toggle('hover', r <= hoverR && r > rating);
      });
    });
  });

  // Clear hover on leave
  $('stars').addEventListener('mouseleave', () => {
    stars.forEach(s => s.classList.remove('hover'));
  });

  function updateStars() {
    stars.forEach(s => {
      s.classList.toggle('active', parseInt(s.dataset.r, 10) <= rating);
    });
    $('rating-text').textContent = ratingLabels[rating] || '';
  }

  // ===== Next button =====
  $('btn-next').addEventListener('click', async () => {
    if (rating < 3) {
      // NEGATIVE: log as filtered, show feedback screen
      showScreen('negative');
      logReview('filtered');
    } else {
      // POSITIVE: log as ai_generated, show review screen
      showScreen('positive');
      generateReview();
      logReview('ai_generated');
    }
  });

  // ===== Log review event =====
  async function logReview(status) {
    try {
      const res = await fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId, rating, status })
      });
      if (res.ok) {
        const data = await res.json();
        reviewLogId = data.reviewId;
      }
    } catch (_) {
      // Non-blocking — tracking failure should never break the customer flow
    }
  }

  // ===== Update review status =====
  async function updateReviewStatus(status, extras) {
    if (!reviewLogId) return;
    try {
      await fetch(`/api/track/${reviewLogId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...extras })
      });
    } catch (_) {}
  }

  // ===== Generate AI Review =====
  async function generateReview() {
    $('review-text').textContent = 'Generating your review...';
    $('btn-copy').disabled = true;
    $('btn-go-google').disabled = true;

    try {
      const res = await fetch('/api/generate-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId,
          rating,
          keywords: []
        })
      });

      if (!res.ok) throw new Error('Generation failed');

      const data = await res.json();
      currentReview = data.review;

      // Display
      $('review-stars').textContent = '\u2605'.repeat(rating);
      $('review-text').textContent = currentReview;
      $('btn-copy').disabled = false;
      $('btn-go-google').disabled = false;

      // Update log with generated text
      updateReviewStatus('ai_generated', { reviewText: currentReview });
    } catch (err) {
      $('review-text').textContent = 'Could not generate review. Please write your own!';
    }
  }

  // ===== Regenerate =====
  $('btn-regenerate').addEventListener('click', () => {
    generateReview();
  });

  // ===== Copy =====
  $('btn-copy').addEventListener('click', async () => {
    if (!currentReview) return;
    await copyText(currentReview);
    showToast();
    updateReviewStatus('copied', { reviewText: currentReview });
  });

  // ===== Go to Google =====
  $('btn-go-google').addEventListener('click', async () => {
    if (!currentReview || !businessConfig) return;

    // Include the rating as the first line so the customer knows what to select on Google
    const pasteText = `${rating}/5 stars
${currentReview}`;
    await copyText(pasteText);
    showToast();
    updateReviewStatus('redirected_to_google', { reviewText: currentReview });

    // Wait a moment so user sees the toast, then redirect
    setTimeout(() => {
      window.open(businessConfig.googleReviewUrl, '_blank', 'noopener,noreferrer');
    }, 800);
  });

  // ===== Send negative feedback (optional) =====
  $('btn-send-feedback').addEventListener('click', async () => {
    const feedbackEl = $('negative-feedback');
    const feedbackText = feedbackEl ? feedbackEl.value || '' : '';
    updateReviewStatus('filtered', { feedbackText });
    $('btn-send-feedback').style.display = 'none';
    if (feedbackEl) feedbackEl.style.display = 'none';
    $('feedback-sent').style.display = 'block';
  });

  // ===== Helpers =====
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for older browsers
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }

  function showToast() {
    const toast = $('toast');
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
  }

  // ===== Start =====
  init();

})();
