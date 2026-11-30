const express = require('express');
const multer = require('multer');
const path = require('path');
const Product = require('../models/Product');
const Review = require('../models/Review');
const { auth, requireRole, requireVerified, requireApproved } = require('../middleware/auth');

const router = express.Router();

// Multer configuration for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Get all products with filters
router.get('/', async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, featured, page = 1, limit = 12 } = req.query;
    
    let query = { isActive: true };
    
    if (category) query.category = category;
    if (search) query.$text = { $search: search };
    if (featured === 'true') query.isFeatured = true;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const products = await Product.find(query)
      .populate('vendor', 'name businessName rating')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Product.countDocuments(query);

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

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('vendor', 'name businessName rating storeDescription');
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const reviews = await Review.find({ product: product._id })
      .populate('customer', 'name')
      .sort({ createdAt: -1 });

    res.json({ product, reviews });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create product (vendors only)
router.post('/', auth, requireRole(['vendor']), requireVerified, requireApproved, upload.array('images', 10), async (req, res) => {
  try {
    const { name, description, price, category, stock, variants, tags } = req.body;
    
    const images = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];

    const product = new Product({
      name,
      description,
      price: Number(price),
      category,
      vendor: req.user._id,
      images,
      stock: Number(stock),
      variants: variants ? JSON.parse(variants) : [],
      tags: tags ? JSON.parse(tags) : []
    });

    await product.save();
    await product.populate('vendor', 'name businessName');

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update product (vendor only - own products)
router.put('/:id', auth, requireRole(['vendor']), requireVerified, requireApproved, upload.array('images', 10), async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, vendor: req.user._id });
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const { name, description, price, category, stock, variants, tags, isActive } = req.body;
    
    if (req.files && req.files.length > 0) {
      product.images = req.files.map(file => `/uploads/${file.filename}`);
    }

    if (name) product.name = name;
    if (description) product.description = description;
    if (price) product.price = Number(price);
    if (category) product.category = category;
    if (stock !== undefined) product.stock = Number(stock);
    if (variants) product.variants = JSON.parse(variants);
    if (tags) product.tags = JSON.parse(tags);
    if (isActive !== undefined) product.isActive = isActive;

    await product.save();
    await product.populate('vendor', 'name businessName');

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vendor's products
router.get('/vendor/my-products', auth, requireRole(['vendor']), async (req, res) => {
  try {
    const products = await Product.find({ vendor: req.user._id })
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add product review
router.post('/:id/reviews', auth, requireRole(['customer']), requireVerified, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    
    const existingReview = await Review.findOne({
      product: req.params.id,
      customer: req.user._id
    });

    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this product' });
    }

    const review = new Review({
      product: req.params.id,
      customer: req.user._id,
      rating: Number(rating),
      comment
    });

    await review.save();

    // Update product rating
    const reviews = await Review.find({ product: req.params.id });
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    
    const product = await Product.findByIdAndUpdate(req.params.id, {
      rating: avgRating,
      reviewCount: reviews.length
    }, { new: true });

    // Update vendor rating based on all their products
    const User = require('../models/User');
    const vendorProducts = await Product.find({ vendor: product.vendor });
    const totalRating = vendorProducts.reduce((sum, p) => sum + (p.rating || 0), 0);
    const productsWithRatings = vendorProducts.filter(p => p.rating > 0).length;
    const vendorRating = productsWithRatings > 0 ? totalRating / productsWithRatings : 0;
    
    await User.findByIdAndUpdate(product.vendor, { rating: vendorRating });

    await review.populate('customer', 'name');
    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get featured products
router.get('/featured', async (req, res) => {
  try {
    const products = await Product.find({ isActive: true, isFeatured: true })
      .populate('vendor', 'name businessName rating')
      .sort({ createdAt: -1 })
      .limit(8);

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;