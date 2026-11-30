const express = require('express');
const multer = require('multer');
const path = require('path');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Multer configuration for logo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, 'logo-' + Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Update profile
router.put('/profile', auth, upload.single('storeLogo'), async (req, res) => {
  try {
    const { name, phone, address, businessName, storeDescription } = req.body;
    
    const user = await User.findById(req.user._id);
    
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (address) user.address = address;
    if (businessName && user.role === 'vendor') user.businessName = businessName;
    if (storeDescription && user.role === 'vendor') user.storeDescription = storeDescription;
    
    // Handle logo upload for vendors
    if (req.file && user.role === 'vendor') {
      user.storeLogo = `/uploads/${req.file.filename}`;
    }

    await user.save();

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        businessName: user.businessName,
        storeDescription: user.storeDescription,
        storeLogo: user.storeLogo,
        rating: user.rating
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor profile (public)
router.get('/vendor/:id', async (req, res) => {
  try {
    const vendor = await User.findOne({ 
      _id: req.params.id, 
      role: 'vendor', 
      isApproved: true 
    }).select('name businessName storeDescription storeLogo rating totalSales createdAt');

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    res.json(vendor);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor commission dashboard
router.get('/vendor/commission/dashboard', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    
    const transactions = await Transaction.find({ vendor: req.user._id })
      .populate('order', 'orderNumber createdAt')
      .sort({ createdAt: -1 });
    
    const totalEarnings = transactions.reduce((sum, t) => sum + t.vendorAmount, 0);
    const totalCommission = transactions.reduce((sum, t) => sum + t.commission, 0);
    const totalSales = transactions.reduce((sum, t) => sum + t.amount, 0);
    
    res.json({
      commissionRate: vendor.commissionRate,
      wallet: vendor.wallet,
      totalEarnings,
      totalCommission,
      totalSales,
      transactionCount: transactions.length,
      recentTransactions: transactions.slice(0, 10)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor transactions
router.get('/vendor/transactions', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const transactions = await Transaction.find({ vendor: req.user._id })
      .populate('order', 'orderNumber createdAt totalAmount')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Transaction.countDocuments({ vendor: req.user._id });
    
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

module.exports = router;