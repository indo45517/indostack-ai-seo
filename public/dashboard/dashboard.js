(function () {
  'use strict';

  var API = window.location.origin;
  var currentUser = null;
  var currentBusiness = null;

  // ===== TOAST =====
  function showToast(msg) {
    var t = document.getElementById('dash-toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 2500);
  }

  // ===== AUTH CHECK =====
  async function checkAuth() {
    try {
      var res = await fetch(API + '/api/auth/me', { credentials: 'include' });
      if (!res.ok) throw new Error('Not authenticated');
      var data = await res.json();
      currentUser = data.user;
      currentBusiness = data.user.business;

      if (!currentBusiness) {
        document.querySelector('.main').innerHTML =
          '<div class="no-biz"><div class="card"><h2>No Business Linked</h2>' +
          '<p class="sub" style="margin-top:8px">Contact your admin to link a business to your account.</p></div></div>';
        document.getElementById('user-name').textContent = currentUser.name;
        document.getElementById('user-email').textContent = currentUser.email;
        return;
      }

      document.getElementById('user-name').textContent = currentUser.name;
      document.getElementById('user-email').textContent = currentUser.email;
      document.getElementById('biz-name-header').textContent = currentBusiness.name;

      loadOverview();
      loadQR();
    } catch (err) {
      window.location.href = '/login';
    }
  }

  // ===== NAVIGATION =====
  document.querySelectorAll('.nav-link').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var page = link.dataset.page;

      document.querySelectorAll('.nav-link').forEach(function (l) { l.classList.remove('active'); });
      link.classList.add('active');

      document.querySelectorAll('.page').forEach(function (p) { p.classList.remove('active'); });
      var pageEl = document.getElementById('page-' + page);
      if (pageEl) pageEl.classList.add('active');

      switch (page) {
        case 'overview': loadOverview(); break;
        case 'reviews': reviewPage = 1; loadReviews(); break;
        case 'seo': loadSEO(); break;
        case 'reports': loadReportHistory(); break;
        case 'settings': loadSettings(); break;
      }
    });
  });

  // ===== LOGOUT =====
  document.getElementById('btn-logout').addEventListener('click', async function () {
    await fetch(API + '/api/auth/logout', { method: 'POST', credentials: 'include' });
    localStorage.removeItem('token');
    window.location.href = '/login';
  });

  // ===== OVERVIEW =====
  async function loadOverview() {
    try {
      var res = await fetch(API + '/api/dashboard/stats', { credentials: 'include' });
      var data = await res.json();

      document.getElementById('s-total').textContent = data.overview.totalReviews;
      document.getElementById('s-positive').textContent = data.overview.positiveReviews;
      document.getElementById('s-filtered').textContent = data.overview.filteredReviews;
      document.getElementById('s-rating').textContent = data.overview.avgRating || '—';

      // Rating bars
      var maxCount = Math.max.apply(null, Object.values(data.ratingDistribution).concat([1]));
      document.getElementById('rating-bars').innerHTML = [5, 4, 3, 2, 1].map(function (star) {
        var count = data.ratingDistribution[star] || 0;
        var pct = (count / maxCount) * 100;
        var cls = star >= 4 ? 'high' : star === 3 ? 'mid' : 'low';
        return '<div class="rating-bar-row">' +
          '<span class="stars">' + star + ' ★</span>' +
          '<div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + pct + '%"></div></div>' +
          '<span class="bar-count">' + count + '</span>' +
          '</div>';
      }).join('');

      // Trend
      var change = data.trend.change;
      var arrow = change > 0 ? '↑' : change < 0 ? '↓' : '→';
      var cls = change > 0 ? 'up' : change < 0 ? 'down' : 'same';
      document.getElementById('trend-info').innerHTML =
        '<div class="trend-big">' + data.trend.thisWeek + ' reviews</div>' +
        '<div class="trend-change ' + cls + '">' + arrow + ' ' + Math.abs(change) + '% vs last week</div>' +
        '<div class="trend-sub">Last week: ' + data.trend.lastWeek + ' reviews</div>';

      // Recent reviews
      document.getElementById('recent-reviews').innerHTML = data.recentReviews.length > 0
        ? data.recentReviews.map(reviewHTML).join('')
        : '<p class="sub" style="text-align:center;padding:20px">No reviews yet. Share your QR code to start collecting!</p>';

    } catch (err) {
      console.error('Overview error:', err);
    }
  }

  // ===== REVIEWS PAGE =====
  var reviewPage = 1;

  async function loadReviews() {
    var status = document.getElementById('filter-status').value;
    var rating = document.getElementById('filter-rating').value;

    try {
      var params = new URLSearchParams({ page: reviewPage, limit: 15 });
      if (status) params.set('status', status);
      if (rating) params.set('rating', rating);

      var res = await fetch(API + '/api/dashboard/reviews?' + params, { credentials: 'include' });
      var data = await res.json();

      document.getElementById('all-reviews').innerHTML = data.reviews.length > 0
        ? data.reviews.map(reviewHTML).join('')
        : '<p class="sub" style="text-align:center;padding:30px">No reviews match your filters</p>';

      var pages = data.pagination.pages;
      if (pages > 1) {
        document.getElementById('pagination').innerHTML = Array.from({ length: pages }, function (_, i) {
          return '<button class="' + (i + 1 === reviewPage ? 'active' : '') + '" data-p="' + (i + 1) + '">' + (i + 1) + '</button>';
        }).join('');

        document.querySelectorAll('#pagination button').forEach(function (btn) {
          btn.addEventListener('click', function () {
            reviewPage = parseInt(btn.dataset.p);
            loadReviews();
          });
        });
      } else {
        document.getElementById('pagination').innerHTML = '';
      }
    } catch (err) {
      console.error('Reviews error:', err);
    }
  }

  document.getElementById('filter-status').addEventListener('change', function () { reviewPage = 1; loadReviews(); });
  document.getElementById('filter-rating').addEventListener('change', function () { reviewPage = 1; loadReviews(); });

  // ===== SEO PAGE =====
  async function loadSEO() {
    try {
      var res = await fetch(API + '/api/seo/score', { credentials: 'include' });
      var data = await res.json();

      var score = data.seoScore;
      document.getElementById('seo-score').textContent = score;
      var circle = document.getElementById('seo-circle');
      circle.style.background = 'conic-gradient(var(--primary) ' + (score * 3.6) + 'deg, #e0e0e0 0deg)';

      document.getElementById('seo-breakdown').innerHTML = Object.entries(data.scoreBreakdown)
        .map(function (entry) {
          return '<div class="breakdown-item">' +
            '<span class="label">' + formatLabel(entry[0]) + ' (' + entry[1].value + ')</span>' +
            '<span class="score">' + entry[1].score + '/' + entry[1].max + '</span>' +
            '</div>';
        }).join('');

      document.getElementById('seo-metrics').innerHTML = Object.entries(data.metrics)
        .map(function (entry) {
          return '<div class="metric-item">' +
            '<span class="label">' + formatLabel(entry[0]) + '</span>' +
            '<span class="value">' + entry[1] + '</span>' +
            '</div>';
        }).join('');

      document.getElementById('keywords').innerHTML = data.topKeywords.length > 0
        ? data.topKeywords.map(function (k) {
            return '<span class="keyword-tag">' + escapeHTML(k.word) + ' (' + k.count + ')</span>';
          }).join('')
        : '<p class="sub">No keyword data yet. Reviews need to accumulate.</p>';

      document.getElementById('recommendations').innerHTML = data.recommendations
        .map(function (r) {
          return '<div class="rec-item ' + r.priority + '">' +
            '<span class="icon">' + r.icon + '</span>' +
            '<div><div class="title">' + escapeHTML(r.title) + '</div>' +
            '<div class="desc">' + escapeHTML(r.description) + '</div></div>' +
            '</div>';
        }).join('');

    } catch (err) {
      console.error('SEO error:', err);
    }
  }

  // ===== REPORTS =====
  document.getElementById('report-type').addEventListener('change', function (e) {
    document.getElementById('custom-dates').style.display =
      e.target.value === 'custom' ? 'flex' : 'none';
  });

  document.getElementById('btn-gen-report').addEventListener('click', async function () {
    var type = document.getElementById('report-type').value;
    var params = new URLSearchParams({ type: type });

    if (type === 'custom') {
      params.set('from', document.getElementById('report-from').value);
      params.set('to', document.getElementById('report-to').value);
    }

    try {
      var res = await fetch(API + '/api/reports/generate?' + params, { credentials: 'include' });
      var data = await res.json();

      if (!data.success) throw new Error('Failed to generate');

      var r = data.report;
      document.getElementById('report-result').style.display = 'block';
      document.getElementById('report-data').innerHTML =
        '<div class="metrics-list">' +
        '<div class="metric-item"><span class="label">Period</span><span class="value">' + new Date(r.dateRange.from).toLocaleDateString() + ' — ' + new Date(r.dateRange.to).toLocaleDateString() + '</span></div>' +
        '<div class="metric-item"><span class="label">Total Reviews</span><span class="value">' + r.totalReviews + '</span></div>' +
        '<div class="metric-item"><span class="label">Published</span><span class="value">' + r.publishedCount + '</span></div>' +
        '<div class="metric-item"><span class="label">Filtered</span><span class="value">' + r.filteredCount + '</span></div>' +
        '<div class="metric-item"><span class="label">Average Rating</span><span class="value">' + r.averageRating + '/5</span></div>' +
        '<div class="metric-item"><span class="label">Conversion Rate</span><span class="value">' + r.conversionRate + '%</span></div>' +
        '</div>';

      loadReportHistory();
    } catch (err) {
      showToast('Failed to generate report');
    }
  });

  document.getElementById('btn-dl-pdf').addEventListener('click', function () {
    var type = document.getElementById('report-type').value;
    var params = new URLSearchParams({ type: type });

    if (type === 'custom') {
      params.set('from', document.getElementById('report-from').value);
      params.set('to', document.getElementById('report-to').value);
    }

    window.open(API + '/api/reports/pdf?' + params, '_blank');
  });

  async function loadReportHistory() {
    try {
      var res = await fetch(API + '/api/reports/history', { credentials: 'include' });
      var data = await res.json();

      document.getElementById('report-history').innerHTML = data.reports.length > 0
        ? data.reports.map(function (r) {
            return '<div class="review-item">' +
              '<div class="review-content">' +
              '<div class="text">' + r.type + ' report — ' + (r.data && r.data.totalReviews || 0) + ' reviews</div>' +
              '<div class="meta">' + new Date(r.createdAt).toLocaleDateString() + '</div>' +
              '</div></div>';
          }).join('')
        : '<p class="sub" style="text-align:center;padding:20px">No reports generated yet</p>';
    } catch (err) {
      console.error('Report history error:', err);
    }
  }

  // ===== QR =====
  function loadQR() {
    if (!currentBusiness) return;
    var id = currentBusiness.id;
    document.getElementById('qr-image').src = API + '/api/qr/' + encodeURIComponent(id);
    document.getElementById('qr-download').href = API + '/api/qr/' + encodeURIComponent(id);
    document.getElementById('qr-card').href = API + '/api/qr/' + encodeURIComponent(id) + '/card';
    document.getElementById('review-url').textContent = API + '/review/' + id;
  }

  // ===== SETTINGS =====
  function loadSettings() {
    if (!currentBusiness) return;
    var biz = currentBusiness;
    document.getElementById('set-name').value = biz.name || '';
    document.getElementById('set-industry').value = biz.industry || 'other';
    document.getElementById('set-color').value = /^#[0-9A-Fa-f]{6}$/.test(biz.primaryColor) ? biz.primaryColor : '#4F46E5';
    document.getElementById('set-context').value = biz.aiContext || '';
    document.getElementById('set-keywords').value = (biz.aiKeywords || []).join(', ');
  }

  document.getElementById('settings-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      var res = await fetch(API + '/api/dashboard/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: document.getElementById('set-name').value.trim(),
          industry: document.getElementById('set-industry').value,
          primaryColor: document.getElementById('set-color').value,
          aiContext: document.getElementById('set-context').value.trim(),
          aiKeywords: document.getElementById('set-keywords').value
            .split(',').map(function (k) { return k.trim(); }).filter(Boolean)
        })
      });

      if (!res.ok) throw new Error('Save failed');
      showToast('Settings saved!');
      checkAuth();
    } catch (err) {
      showToast('Error saving: ' + err.message);
    }
  });

  // ===== HELPERS =====
  function reviewHTML(r) {
    var statusClass = r.status === 'filtered' ? 'status-filtered' : 'status-published';
    var statusLabel = r.status === 'filtered' ? 'Filtered' : 'Published';
    var stars = '';
    for (var i = 0; i < r.rating; i++) { stars += '★'; }
    return '<div class="review-item">' +
      '<div class="review-rating">' + stars + '</div>' +
      '<div class="review-content">' +
      '<div class="text">' + escapeHTML(r.reviewText || r.feedbackText || 'No text') + '</div>' +
      '<div class="meta">' + escapeHTML(r.customerName || 'Anonymous') + ' · ' + new Date(r.createdAt).toLocaleDateString() + '</div>' +
      '</div>' +
      '<span class="review-status ' + statusClass + '">' + statusLabel + '</span>' +
      '</div>';
  }

  function formatLabel(key) {
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, function (s) { return s.toUpperCase(); });
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ===== INIT =====
  checkAuth();
})();
