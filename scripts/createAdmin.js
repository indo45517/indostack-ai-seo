require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const ADMIN_EMAIL = process.argv[2] || 'admin@indostack.com';
const ADMIN_PASSWORD = process.argv[3] || 'Admin@123456';
const ADMIN_NAME = process.argv[4] || 'Admin';

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const existing = await User.findOne({ email: ADMIN_EMAIL });
  if (existing) {
    console.log(`⚠️  User ${ADMIN_EMAIL} already exists (role: ${existing.role})`);
    if (existing.role !== 'super_admin') {
      existing.role = 'super_admin';
      await existing.save();
      console.log('   → Updated to super_admin');
    }
    process.exit(0);
  }

  const admin = await User.create({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    name: ADMIN_NAME,
    role: 'super_admin'
  });

  console.log('✅ Admin created:');
  console.log(`   Email:    ${admin.email}`);
  console.log(`   Password: ${ADMIN_PASSWORD}`);
  console.log(`   Role:     ${admin.role}`);
  console.log(`\n   Login at: ${process.env.BASE_URL || 'http://localhost:3000'}/login`);
  process.exit(0);
}).catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
