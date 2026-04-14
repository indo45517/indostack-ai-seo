require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const result = await User.updateMany({ role: 'admin' }, { $set: { role: 'super_admin' } });
  console.log('Migrated:', result.modifiedCount, 'users from admin -> super_admin');
  const users = await User.find({}, 'email role');
  users.forEach(u => console.log(' -', u.email, '|', u.role));
  process.exit(0);
}).catch(err => { console.error(err.message); process.exit(1); });
