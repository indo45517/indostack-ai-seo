require('dotenv').config();
const mongoose = require('mongoose');
const Business = require('../models/Business');
const SeoTask = require('../models/SeoTask');
const User = require('../models/User');
const { getDefaultChecklist } = require('../templates/seoChecklists');

const TARGET_BUSINESS_ID = process.argv[2]; // optional: seed for specific business

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  // Find admin for assignedTo
  const admin = await User.findOne({ role: 'super_admin' });
  if (!admin) {
    console.error('❌ No super_admin found. Run createAdmin.js first.');
    process.exit(1);
  }

  // Get businesses to seed
  const query = TARGET_BUSINESS_ID ? { businessId: TARGET_BUSINESS_ID } : {};
  const businesses = await Business.find(query);

  if (businesses.length === 0) {
    console.log('No businesses found to seed.');
    process.exit(0);
  }

  let totalSeeded = 0;

  for (const business of businesses) {
    const existingCount = await SeoTask.countDocuments({ businessId: business.businessId });
    if (existingCount > 0) {
      console.log(`⏭  ${business.name} (${business.businessId}) — ${existingCount} tasks already exist, skipping`);
      continue;
    }

    const checklist = getDefaultChecklist(business._id, business.businessId, admin._id);
    await SeoTask.insertMany(checklist);
    totalSeeded += checklist.length;
    console.log(`✅ ${business.name} — seeded ${checklist.length} tasks`);
  }

  console.log(`\n🎉 Done. Total tasks seeded: ${totalSeeded}`);
  process.exit(0);
}).catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
