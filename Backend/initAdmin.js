const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const initializeAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ 
      email: process.env.ADMIN_EMAIL || 'admin@marketplace.com' 
    });

    if (existingAdmin) {
      console.log('Admin user already exists');
      process.exit(0);
    }

    // Create admin user
    const adminUser = new User({
      name: 'Administrator',
      email: process.env.ADMIN_EMAIL || 'admin@marketplace.com',
      password: process.env.ADMIN_PASSWORD || 'admin123',
      role: 'admin',
      isVerified: true,
      isApproved: true
    });

    await adminUser.save();
    console.log('Admin user created successfully');
    console.log('Email:', adminUser.email);
    console.log('Password:', process.env.ADMIN_PASSWORD || 'admin123');
    
    // Create test vendor
    const testVendor = new User({
      name: 'Test Vendor',
      businessName: 'Test Store',
      email: 'vendor@test.com',
      password: 'vendor123',
      role: 'vendor',
      isVerified: true,
      isApproved: true
    });
    await testVendor.save();
    console.log('Test vendor created: vendor@test.com / vendor123');
    
    // Create test customer
    const testCustomer = new User({
      name: 'Test Customer',
      email: 'customer@test.com',
      password: 'customer123',
      role: 'customer',
      isVerified: true
    });
    await testCustomer.save();
    console.log('Test customer created: customer@test.com / customer123');
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exit(1);
  }
};

initializeAdmin();