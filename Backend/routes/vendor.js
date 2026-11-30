const express = require('express');
const multer = require('multer');
const path = require('path');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { auth, requireRole } = require('../middleware/auth');
const { sendShippingUpdate } = require('../utils/emailService');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'vendor-logo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

const router = express.Router();

// Vendor dashboard stats
router.get('/dashboard', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const vendorId = req.user._id;
    
    const totalProducts = await Product.countDocuments({ vendor: vendorId });
    const activeProducts = await Product.countDocuments({ vendor: vendorId, isActive: true });
    const lowStockProducts = await Product.countDocuments({ vendor: vendorId, stock: { $lte: 5 } });
    
    const orders = await Order.find({ 'items.vendor': vendorId });
    const totalOrders = orders.length;
    
    const totalSales = orders.reduce((sum, order) => {
      const vendorItems = order.items.filter(item => item.vendor.toString() === vendorId.toString());
      return sum + vendorItems.reduce((itemSum, item) => itemSum + (item.price * item.quantity), 0);
    }, 0);
    
    const commission = totalSales * 0.1;
    
    const recentOrders = await Order.find({ 'items.vendor': vendorId })
      .populate('customer', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      stats: {
        totalProducts,
        activeProducts,
        lowStockProducts,
        totalOrders,
        totalSales,
        commission
      },
      recentOrders: recentOrders.map(order => ({
        _id: order._id,
        total: order.items
          .filter(item => item.vendor.toString() === vendorId.toString())
          .reduce((sum, item) => sum + (item.price * item.quantity), 0),
        status: order.items.find(item => item.vendor.toString() === vendorId.toString())?.status || 'pending'
      }))
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor products
router.get('/products', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const products = await Product.find({ vendor: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor orders
router.get('/orders', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const orders = await Order.find({ 'items.vendor': req.user._id })
      .populate('customer', 'name email')
      .populate('items.product', 'name')
      .sort({ createdAt: -1 });

    const vendorOrders = orders.map(order => {
      const vendorItems = order.items.filter(item => 
        item.vendor.toString() === req.user._id.toString()
      );
      
      return {
        _id: order._id,
        orderNumber: order.orderNumber,
        customer: order.customer,
        items: vendorItems,
        totalAmount: vendorItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        status: vendorItems[0]?.status || 'pending',
        createdAt: order.createdAt
      };
    });

    res.json({ orders: vendorOrders });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor profile
router.get('/profile', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id).select('-password');
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update vendor profile
router.put('/profile', auth, requireRole(['vendor']), upload.single('storeLogo'), async (req, res) => {
  try {
    const { businessName, phone, storeDescription, street, city, state, zipCode } = req.body;
    
    const vendor = await User.findById(req.user._id);
    
    if (businessName) vendor.businessName = businessName;
    if (phone) vendor.phone = phone;
    if (storeDescription) vendor.storeDescription = storeDescription;
    
    // Handle address
    if (street || city || state || zipCode) {
      if (!vendor.address) vendor.address = {};
      if (street) vendor.address.street = street;
      if (city) vendor.address.city = city;
      if (state) vendor.address.state = state;
      if (zipCode) vendor.address.zipCode = zipCode;
    }
    
    // Handle logo upload
    if (req.file) {
      vendor.storeLogo = `/uploads/${req.file.filename}`;
    }
    
    await vendor.save();
    
    res.json({ message: 'Profile updated successfully', vendor });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor commission data
router.get('/commission', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const vendorId = req.user._id;
    
    const orders = await Order.find({ 'items.vendor': vendorId, paymentStatus: 'paid' });
    
    let totalSales = 0;
    const transactions = [];
    
    orders.forEach(order => {
      const vendorItems = order.items.filter(item => item.vendor.toString() === vendorId.toString());
      const orderTotal = vendorItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      
      totalSales += orderTotal;
      
      transactions.push({
        orderId: order.orderNumber,
        date: order.createdAt,
        saleAmount: orderTotal,
        commission: orderTotal * 0.1,
        earnings: orderTotal * 0.9
      });
    });
    
    const totalEarnings = totalSales * 0.9;
    const platformCommission = totalSales * 0.1;
    const pendingPayout = totalEarnings; // Assuming all earnings are pending
    
    res.json({
      totalSales,
      totalEarnings,
      platformCommission,
      pendingPayout,
      transactions: transactions.slice(0, 10) // Recent 10 transactions
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update product status
router.put('/products/:id', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const { isActive } = req.body;
    
    const product = await Product.findOne({ _id: req.params.id, vendor: req.user._id });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    product.isActive = isActive;
    await product.save();
    
    res.json({ message: 'Product updated successfully', product });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete vendor product
router.delete('/products/:id', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, vendor: req.user._id });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update order status
router.put('/orders/:id/status', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const { status } = req.body;
    
    const order = await Order.findById(req.params.id).populate('customer', 'name email');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Update status for vendor's items only
    order.items.forEach(item => {
      if (item.vendor.toString() === req.user._id.toString()) {
        item.status = status;
      }
    });
    
    await order.save();
    
    // Send email notification for status updates
    if (['processing', 'shipped', 'delivered'].includes(status)) {
      await sendShippingUpdate(order.customer.email, order, status);
    }
    
    res.json({ message: 'Order status updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;