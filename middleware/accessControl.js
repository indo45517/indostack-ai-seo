// Re-export canAccessBusiness for legacy route imports
const { canAccessBusiness } = require('./auth');
module.exports = { canAccessBusiness };
