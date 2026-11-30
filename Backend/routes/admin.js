const express = require('express');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const Category = require('../models/Category');
const Settings = require('../models/Settings');
const { auth, requireRole } = require('../middleware/auth');
const { sendVendorApproval } = require('../utils/emailService');

const router = express.Router();

// Admin dashboard stats
router.get('/dashboard', auth, requireRole(['admin']), async (req, res) => {
  try {
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalVendors = await User.countDocuments({ role: 'vendor' });
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    const pendingVendors = await User.countDocuments({ role: 'vendor', isApproved: false });
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();
    
    console.log('User counts:', { totalCustomers, totalVendors, totalAdmins }); // Debug log
    
    const totalSales = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const recentOrders = await Order.find()
      .populate('customer', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      stats: {
        totalCustomers,
        totalVendors,
        totalAdmins,
        pendingVendors,
        totalProducts,
        totalOrders,
        totalSales: totalSales[0]?.total || 0
      },
      recentOrders
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all users
router.get('/users', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;
    
    let query = {};
    if (role) query.role = role;

    const users = await User.find(query)
      .select('-password -verificationToken')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Approve/reject vendor
router.put('/vendors/:id/approval', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { isApproved } = req.body;
    
    const vendor = await User.findOne({ _id: req.params.id, role: 'vendor' });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    vendor.isApproved = isApproved;
    await vendor.save();

    // Send approval/rejection email
    await sendVendorApproval(vendor.email, vendor.name || vendor.businessName, isApproved);

    res.json({ message: `Vendor ${isApproved ? 'approved' : 'rejected'}`, vendor });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all products
router.get('/products', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const products = await Product.find()
      .populate('vendor', 'name businessName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Product.countDocuments();

    res.json({
      products,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Toggle product status
router.put('/products/:id/status', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { isActive } = req.body;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.isActive = isActive;
    await product.save();

    res.json({ message: 'Product status updated', product });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all orders
router.get('/orders', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const orders = await Order.find()
      .populate('customer', 'name email')
      .populate('items.product', 'name')
      .populate('items.vendor', 'name businessName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Order.countDocuments();

    res.json({
      orders,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Block/unblock user
router.put('/users/:id/status', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { isActive } = req.body;
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Cannot modify admin user' });
    }

    user.isActive = isActive;
    await user.save();

    res.json({ message: `User ${isActive ? 'activated' : 'blocked'}`, user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get platform analytics
router.get('/analytics', auth, requireRole(['admin']), async (req, res) => {
  try {
    const totalRevenue = await Transaction.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    
    const totalCommission = await Transaction.aggregate([
      { $group: { _id: null, total: { $sum: '$commission' } } }
    ]);

    const monthlyOrders = await Order.aggregate([
      {
        $group: {
          _id: { 
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);

    res.json({
      totalRevenue: totalRevenue[0]?.total || 0,
      totalCommission: totalCommission[0]?.total || 0,
      monthlyOrders
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Set featured products
router.put('/products/:id/featured', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { isFeatured } = req.body;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.isFeatured = isFeatured;
    await product.save();

    res.json({ message: 'Product featured status updated', product });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update commission rates
router.put('/vendors/:id/commission', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { commissionRate } = req.body;
    
    const vendor = await User.findOne({ _id: req.params.id, role: 'vendor' });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    vendor.commissionRate = commissionRate;
    await vendor.save();

    res.json({ message: 'Commission rate updated', vendor });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete user
router.delete('/users/:id', auth, requireRole(['admin']), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Cannot delete admin user' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Edit product (admin)
router.put('/products/:id', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { name, description, price, stock, isActive } = req.body;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.name = name;
    product.description = description;
    product.price = price;
    product.stock = stock;
    product.isActive = isActive;
    
    await product.save();
    res.json({ message: 'Product updated successfully', product });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete product (admin)
router.delete('/products/:id', auth, requireRole(['admin']), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all transactions
router.get('/transactions', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const transactions = await Transaction.find()
      .populate('vendor', 'name businessName')
      .populate('order', 'orderNumber createdAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Transaction.countDocuments();
    
    res.json({
      transactions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get commission analytics
router.get('/commission-analytics', auth, requireRole(['admin']), async (req, res) => {
  try {
    const totalCommissionEarned = await Transaction.aggregate([
      { $group: { _id: null, total: { $sum: '$commission' } } }
    ]);
    
    const totalVendorPayouts = await Transaction.aggregate([
      { $group: { _id: null, total: { $sum: '$vendorAmount' } } }
    ]);
    
    const topVendorsByCommission = await Transaction.aggregate([
      {
        $group: {
          _id: '$vendor',
          totalCommission: { $sum: '$commission' },
          totalSales: { $sum: '$amount' },
          transactionCount: { $sum: 1 }
        }
      },
      { $sort: { totalCommission: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'vendor'
        }
      },
      { $unwind: '$vendor' },
      {
        $project: {
          vendorName: '$vendor.name',
          businessName: '$vendor.businessName',
          totalCommission: 1,
          totalSales: 1,
          transactionCount: 1
        }
      }
    ]);
    
    const monthlyCommission = await Transaction.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          commission: { $sum: '$commission' },
          vendorPayouts: { $sum: '$vendorAmount' },
          totalSales: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);
    
    res.json({
      totalCommissionEarned: totalCommissionEarned[0]?.total || 0,
      totalVendorPayouts: totalVendorPayouts[0]?.total || 0,
      topVendorsByCommission,
      monthlyCommission
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get platform settings
router.get('/settings', auth, requireRole(['admin']), async (req, res) => {
  try {
    res.json({
      categories: ['Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Books', 'Beauty'],
      commissionRate: 10,
      termsOfService: '',
      privacyPolicy: '',
      returnPolicy: ''
    });
  } catch (error) {
    console.error('Settings error:', error);
    res.status(500).json({ message: 'Error fetching settings', error: error.message });
  }
});

// Add category
router.post('/settings/categories', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { category } = req.body;
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }
    
    if (!settings.categories.includes(category)) {
      settings.categories.push(category);
      await settings.save();
    }
    
    res.json({ message: 'Category added successfully', categories: settings.categories });
  } catch (error) {
    res.status(500).json({ message: 'Error adding category', error: error.message });
  }
});

// Remove category
router.delete('/settings/categories', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { category } = req.body;
    let settings = await Settings.findOne();
    if (!settings) {
      return res.status(404).json({ message: 'Settings not found' });
    }
    
    settings.categories = settings.categories.filter(cat => cat !== category);
    await settings.save();
    
    res.json({ message: 'Category removed successfully', categories: settings.categories });
  } catch (error) {
    res.status(500).json({ message: 'Error removing category', error: error.message });
  }
});

// Update commission rate
router.put('/settings/commission', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { commissionRate } = req.body;
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }
    
    settings.commissionRate = commissionRate;
    await settings.save();
    
    res.json({ message: 'Commission rate updated successfully', commissionRate: settings.commissionRate });
  } catch (error) {
    res.status(500).json({ message: 'Error updating commission rate', error: error.message });
  }
});

// Update policies
router.put('/settings/policies', auth, requireRole(['admin']), async (req, res) => {
  try {
    const { termsOfService, privacyPolicy, returnPolicy } = req.body;
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }
    
    if (termsOfService !== undefined) settings.termsOfService = termsOfService;
    if (privacyPolicy !== undefined) settings.privacyPolicy = privacyPolicy;
    if (returnPolicy !== undefined) settings.returnPolicy = returnPolicy;
    
    await settings.save();
    
    res.json({ message: 'Policies updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating policies', error: error.message });
  }
});

module.exports = router;