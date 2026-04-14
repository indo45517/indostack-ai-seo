const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.token ||
                  req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      if (req.accepts('html')) return res.redirect('/login');
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(decoded.userId)
      .populate('business')
      .populate('assignedBusinesses');

    if (!user || !user.isActive) {
      if (req.accepts('html')) return res.redirect('/login');
      return res.status(401).json({ error: 'Invalid session' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (req.accepts('html')) return res.redirect('/login');
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Super admin or SEO manager
function adminOrManager(req, res, next) {
  if (!['super_admin', 'seo_manager'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Admin or Manager access required' });
  }
  next();
}

// Super admin only
function adminOnly(req, res, next) {
  if (!['super_admin', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// Client must have a linked business
// Admins can pass ?bizId= to view any business; managers only if assigned
function requireBusiness(req, res, next) {
  if (['super_admin', 'seo_manager'].includes(req.user.role)) {
    if (req.query.bizId) {
      if (req.user.role === 'seo_manager') {
        const hasAccess = req.user.assignedBusinesses?.some(
          b => b.businessId === req.query.bizId || b._id?.toString() === req.query.bizId
        );
        if (!hasAccess) {
          return res.status(403).json({ error: 'Not assigned to this business' });
        }
      }
      req.user.businessId = req.query.bizId;
    }
    return next();
  }
  if (!req.user.businessId) {
    return res.status(400).json({ error: 'No business linked to your account' });
  }
  next();
}

// Check if user can access a specific business
async function canAccessBusiness(req, res, next) {
  try {
    const businessId = req.params.businessId;

    if (req.user.role === 'super_admin') return next();

    if (req.user.role === 'seo_manager') {
      const hasAccess = req.user.assignedBusinesses?.some(
        b => b.businessId === businessId || b._id?.toString() === businessId
      );
      if (hasAccess) return next();
      return res.status(403).json({ error: 'Not assigned to this business' });
    }

    if (req.user.role === 'client') {
      if (req.user.businessId === businessId) return next();
      return res.status(403).json({ error: 'Access denied' });
    }

    return res.status(403).json({ error: 'Access denied' });
  } catch (err) {
    res.status(500).json({ error: 'Access check failed' });
  }
}

module.exports = { authenticate, adminOnly, adminOrManager, requireBusiness, canAccessBusiness };

