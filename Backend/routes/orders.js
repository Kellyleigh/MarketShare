const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { auth, requireRole, requireVerified } = require('../middleware/auth');
const { sendOrderConfirmation, sendShippingUpdate } = require('../utils/emailService');

const router = express.Router();

// Create order
router.post('/', auth, requireRole(['customer']), requireVerified, async (req, res) => {
  try {
    const { items, shippingAddress, paymentId } = req.body;
    
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId).populate('vendor');
      if (!product || product.stock < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product?.name || 'product'}` });
      }

      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        product: product._id,
        vendor: product.vendor._id,
        quantity: item.quantity,
        price: product.price,
        variant: item.variant
      });

      // Update product stock
      product.stock -= item.quantity;
      await product.save();
    }

    const order = new Order({
      customer: req.user._id,
      items: orderItems,
      totalAmount,
      shippingAddress,
      paymentId,
      paymentStatus: paymentId ? 'paid' : 'pending'
    });

    await order.save();

    // Create transactions for commission tracking if payment is made
    if (paymentId) {
      await createTransactions(order);
    }

    await order.populate([
      { path: 'customer', select: 'name email' },
      { path: 'items.product', select: 'name images' },
      { path: 'items.vendor', select: 'name businessName' }
    ]);

    // Send order confirmation email
    await sendOrderConfirmation(order.customer.email, order);

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get customer orders
router.get('/my-orders', auth, requireRole(['customer']), async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate([
        { path: 'items.product', select: 'name images' },
        { path: 'items.vendor', select: 'name businessName' }
      ])
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor orders
router.get('/vendor-orders', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const orders = await Order.find({ 'items.vendor': req.user._id })
      .populate([
        { path: 'customer', select: 'name email' },
        { path: 'items.product', select: 'name images' }
      ])
      .sort({ createdAt: -1 });

    // Filter items to show only vendor's products
    const vendorOrders = orders.map(order => ({
      ...order.toObject(),
      items: order.items.filter(item => item.vendor.toString() === req.user._id.toString())
    }));

    res.json(vendorOrders);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update order item status (vendor only)
router.put('/:orderId/items/:itemIndex/status', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const { status } = req.body;
    const { orderId, itemIndex } = req.params;

    const order = await Order.findById(orderId)
      .populate('customer', 'name email');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const item = order.items[itemIndex];
    if (!item || item.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const oldStatus = item.status;
    item.status = status;
    await order.save();

    // Send email notification for status changes
    if (oldStatus !== status && ['processing', 'shipped', 'delivered'].includes(status)) {
      await sendShippingUpdate(order.customer.email, order, status);
    }

    res.json({ message: 'Order status updated', order });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single order
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate([
        { path: 'customer', select: 'name email' },
        { path: 'items.product', select: 'name images price' },
        { path: 'items.vendor', select: 'name businessName' }
      ]);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check access permissions
    const isCustomer = req.user.role === 'customer' && order.customer._id.toString() === req.user._id.toString();
    const isVendor = req.user.role === 'vendor' && order.items.some(item => item.vendor._id.toString() === req.user._id.toString());
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isVendor && !isAdmin) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Helper function to create transactions for commission tracking
async function createTransactions(order) {
  const vendorSales = new Map();
  
  // Group sales by vendor
  for (const item of order.items) {
    const vendorId = item.vendor.toString();
    const itemTotal = item.price * item.quantity;
    
    if (vendorSales.has(vendorId)) {
      vendorSales.set(vendorId, vendorSales.get(vendorId) + itemTotal);
    } else {
      vendorSales.set(vendorId, itemTotal);
    }
  }
  
  // Create transactions for each vendor
  for (const [vendorId, amount] of vendorSales) {
    const vendor = await User.findById(vendorId);
    const commission = amount * vendor.commissionRate;
    const vendorAmount = amount - commission;
    
    const transaction = new Transaction({
      vendor: vendorId,
      order: order._id,
      amount,
      commission,
      vendorAmount,
      status: 'processed'
    });
    
    await transaction.save();
    
    // Update vendor's total sales and wallet
    vendor.totalSales += amount;
    vendor.wallet += vendorAmount;
    await vendor.save();
  }
}

module.exports = router;