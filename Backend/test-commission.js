// Test script to verify commission tracking is working
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Transaction = require('./models/Transaction');
const Order = require('./models/Order');

const testCommission = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find a vendor user
    const vendor = await User.findOne({ role: 'vendor' });
    if (!vendor) {
      console.log('No vendor found. Creating test vendor...');
      const testVendor = new User({
        name: 'Test Vendor',
        email: 'vendor@test.com',
        password: 'password123',
        role: 'vendor',
        businessName: 'Test Store',
        isVerified: true,
        isApproved: true,
        commissionRate: 0.1,
        wallet: 0,
        totalSales: 0
      });
      await testVendor.save();
      console.log('Test vendor created');
      return;
    }

    console.log('Found vendor:', vendor.name);
    console.log('Commission rate:', vendor.commissionRate);
    console.log('Wallet balance:', vendor.wallet);
    console.log('Total sales:', vendor.totalSales);

    // Check for transactions
    const transactions = await Transaction.find({ vendor: vendor._id });
    console.log('Number of transactions:', transactions.length);

    if (transactions.length > 0) {
      console.log('Sample transaction:', transactions[0]);
    }

    // Test the commission dashboard endpoint logic
    const totalEarnings = transactions.reduce((sum, t) => sum + t.vendorAmount, 0);
    const totalCommission = transactions.reduce((sum, t) => sum + t.commission, 0);
    const totalSales = transactions.reduce((sum, t) => sum + t.amount, 0);

    console.log('Dashboard data would be:');
    console.log({
      commissionRate: vendor.commissionRate,
      wallet: vendor.wallet,
      totalEarnings,
      totalCommission,
      totalSales,
      transactionCount: transactions.length
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
  }
};

testCommission();