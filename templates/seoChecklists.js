function getDefaultChecklist(businessObjectId, businessId, assignedToId) {
  const tasks = [];
  let order = 0;

  function add(category, taskName, priority = 'medium', description = '', recurring = false, freq = 'monthly') {
    tasks.push({
      business: businessObjectId,
      businessId,
      category,
      taskName,
      description,
      status: 'pending',
      priority,
      assignedTo: assignedToId,
      isFromTemplate: true,
      visibleToClient: true,
      isRecurring: recurring,
      recurringFrequency: recurring ? freq : undefined,
      sortOrder: order++
    });
  }

  // ===== ONBOARDING =====
  add('onboarding', 'Business details collected', 'critical', 'NAP, services, hours, target areas');
  add('onboarding', 'NAP (Name, Address, Phone) confirmed', 'critical');
  add('onboarding', 'Primary category finalized', 'high');
  add('onboarding', 'Secondary categories identified', 'medium');
  add('onboarding', 'Google Business Profile access received', 'critical');
  add('onboarding', 'Website access received', 'high');
  add('onboarding', 'Search Console access received', 'high');
  add('onboarding', 'GA4 access received', 'medium');
  add('onboarding', 'Social profile access received', 'medium');
  add('onboarding', 'Competitors identified (3-5)', 'high');
  add('onboarding', 'Target locations identified', 'high');
  add('onboarding', 'Target services/keywords identified', 'high');
  add('onboarding', 'Brand assets collected (logo, photos)', 'medium');
  add('onboarding', 'Review QR page created', 'high');
  add('onboarding', 'Client dashboard login created', 'high');

  // ===== GOOGLE BUSINESS PROFILE =====
  add('gbp', 'Profile claimed', 'critical');
  add('gbp', 'Profile verified', 'critical');
  add('gbp', 'Primary category set', 'critical');
  add('gbp', 'Secondary categories added', 'high');
  add('gbp', 'Business description written', 'high');
  add('gbp', 'Services/Products added', 'high');
  add('gbp', 'Service areas defined', 'medium');
  add('gbp', 'Business hours updated', 'high');
  add('gbp', 'Appointment/booking link added', 'medium');
  add('gbp', 'Website link added', 'high');
  add('gbp', 'Phone number verified', 'high');
  add('gbp', 'Logo uploaded', 'high');
  add('gbp', 'Cover photo uploaded', 'high');
  add('gbp', 'Interior photos uploaded (5+)', 'medium');
  add('gbp', 'Exterior photos uploaded', 'medium');
  add('gbp', 'Team/staff photos uploaded', 'low');
  add('gbp', 'Product/service photos uploaded', 'medium');
  add('gbp', 'Q&A section populated', 'medium');
  add('gbp', 'First Google Post published', 'high');
  add('gbp', 'Review response template created', 'medium');
  add('gbp', 'Publish weekly GBP post', 'medium', 'Offers, updates, events', true, 'weekly');
  add('gbp', 'Respond to new reviews', 'high', 'Reply to all Google reviews', true, 'weekly');

  // ===== WEBSITE SEO =====
  add('website', 'Domain active and accessible', 'critical');
  add('website', 'SSL certificate installed', 'critical');
  add('website', 'Mobile responsive', 'critical');
  add('website', 'Sitemap.xml created and submitted', 'high');
  add('website', 'Robots.txt configured', 'high');
  add('website', 'Pages indexed in Google', 'high');
  add('website', 'Home page title tag optimized', 'critical');
  add('website', 'All page title tags optimized', 'high');
  add('website', 'Meta descriptions added to all pages', 'high');
  add('website', 'H1/H2 heading structure fixed', 'high');
  add('website', 'Local keywords added to content', 'high');
  add('website', 'Service pages created', 'high');
  add('website', 'Location/area pages created', 'medium');
  add('website', 'Contact page with NAP + map', 'high');
  add('website', 'About page created', 'medium');
  add('website', 'FAQ page created', 'medium');
  add('website', 'Testimonials/reviews page', 'medium');
  add('website', 'LocalBusiness schema markup added', 'high');
  add('website', 'Review schema markup added', 'medium');
  add('website', 'FAQ schema markup added', 'medium');
  add('website', 'Internal linking structure improved', 'medium');
  add('website', 'CTA buttons on all pages', 'medium');
  add('website', 'Image alt tags added', 'medium');
  add('website', 'Page speed optimized (mobile)', 'high');
  add('website', 'Page speed optimized (desktop)', 'medium');
  add('website', 'Core Web Vitals passing', 'high');
  add('website', '404 error page created', 'low');
  add('website', 'Google Search Console connected', 'critical');
  add('website', 'GA4 connected and configured', 'high');
  add('website', 'Conversion events set up', 'medium');

  // ===== CITATIONS / LOCAL LISTINGS =====
  add('citations', 'Google Business Profile', 'critical');
  add('citations', 'Justdial listing', 'high');
  add('citations', 'Sulekha listing', 'high');
  add('citations', 'IndiaMART listing', 'medium');
  add('citations', 'Facebook Business Page', 'high');
  add('citations', 'Instagram Business Profile', 'high');
  add('citations', 'Apple Maps listing', 'medium');
  add('citations', 'Bing Places listing', 'medium');
  add('citations', 'Yellow Pages listing', 'low');
  add('citations', 'TradeIndia listing', 'low');
  add('citations', 'Grotal listing', 'low');
  add('citations', 'Hotfrog listing', 'low');
  add('citations', 'Niche directory 1', 'medium', 'Industry-specific directory');
  add('citations', 'Niche directory 2', 'medium', 'Industry-specific directory');
  add('citations', 'NAP consistency check across all listings', 'high', '', true, 'monthly');

  // ===== BACKLINKS =====
  add('backlinks', 'Competitor backlink analysis done', 'high');
  add('backlinks', 'Citation backlinks built (10+)', 'high');
  add('backlinks', 'Social profile backlinks created', 'medium');
  add('backlinks', 'Local directory submissions (5+)', 'medium');
  add('backlinks', 'Web 2.0 profiles created', 'low');
  add('backlinks', 'Guest posting opportunities identified', 'medium');
  add('backlinks', 'Press/PR mention opportunities found', 'low');
  add('backlinks', 'Monthly backlink building (3-5 links)', 'medium', '', true, 'monthly');
  add('backlinks', 'Toxic backlink check', 'medium', '', true, 'monthly');

  // ===== CONTENT =====
  add('content', 'Keyword research completed', 'critical');
  add('content', 'Content calendar created', 'high');
  add('content', 'Service page content written', 'high');
  add('content', 'Location page content written', 'medium');
  add('content', 'FAQ content written', 'medium');
  add('content', 'Blog post #1 published', 'medium');
  add('content', 'Blog post #2 published', 'medium');
  add('content', 'Blog post #3 published', 'medium');
  add('content', 'Monthly blog post', 'medium', 'Publish at least 1 blog per month', true, 'monthly');
  add('content', 'Monthly GBP post', 'medium', 'Publish weekly Google Business posts', true, 'monthly');

  // ===== TECHNICAL SEO =====
  add('technical', 'Broken links check and fix', 'high', '', true, 'monthly');
  add('technical', 'Redirect chain check', 'medium');
  add('technical', 'Duplicate content check', 'medium');
  add('technical', 'Mobile usability issues fixed', 'high');
  add('technical', 'Structured data validation', 'medium');
  add('technical', 'XML sitemap updated after changes', 'medium', '', true, 'monthly');

  // ===== SOCIAL MEDIA =====
  add('social', 'Facebook Business Page created/optimized', 'high');
  add('social', 'Instagram profile optimized', 'high');
  add('social', 'LinkedIn company page created', 'medium');
  add('social', 'Social profiles linked to website', 'medium');
  add('social', 'Monthly social post schedule set up', 'medium', '', true, 'monthly');

  // ===== REVIEW MANAGEMENT =====
  add('review', 'QR code printed and placed', 'high');
  add('review', 'Review generation strategy active', 'high');
  add('review', 'Respond to all new Google reviews', 'high', '', true, 'weekly');
  add('review', 'Monitor review sentiment trends', 'medium', '', true, 'monthly');

  // ===== REPORTING =====
  add('reporting', 'Monthly SEO report generated', 'high', '', true, 'monthly');
  add('reporting', 'Review metrics reported to client', 'medium', '', true, 'monthly');
  add('reporting', 'Keyword ranking report', 'medium', '', true, 'monthly');
  add('reporting', 'Next month action plan shared', 'medium', '', true, 'monthly');

  return tasks;
}

module.exports = { getDefaultChecklist };
