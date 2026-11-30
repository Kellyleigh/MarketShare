const mongoose = require('mongoose');
const User = require('./models/User');
const Product = require('./models/Product');
require('dotenv').config();

const sampleData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Create sample vendor
    let vendor = await User.findOne({ email: 'vendor@example.com' });
    if (!vendor) {
      vendor = new User({
        name: 'John Smith',
        businessName: 'Tech Store',
        email: 'vendor@example.com',
        password: 'vendor123',
        role: 'vendor',
        isVerified: true,
        isApproved: true,
        storeDescription: 'Your one-stop shop for electronics and gadgets'
      });
      await vendor.save();
      console.log('Sample vendor created');
    }

    // Create sample products
    const sampleProducts = [
      {
        name: 'Wireless Bluetooth Headphones',
        description: 'High-quality wireless headphones with noise cancellation and 30-hour battery life.',
        price: 99.99,
        category: 'Electronics',
        vendor: vendor._id,
        stock: 50,
        tags: ['wireless', 'bluetooth', 'headphones', 'audio'],
        isFeatured: true
      },
      {
        name: 'Smart Fitness Watch',
        description: 'Track your fitness goals with this advanced smartwatch featuring heart rate monitoring.',
        price: 199.99,
        category: 'Electronics',
        vendor: vendor._id,
        stock: 30,
        tags: ['smartwatch', 'fitness', 'health', 'wearable'],
        isFeatured: true
      },
      {
        name: 'Organic Cotton T-Shirt',
        description: 'Comfortable and sustainable organic cotton t-shirt available in multiple colors.',
        price: 29.99,
        category: 'Clothing',
        vendor: vendor._id,
        stock: 100,
        variants: [
          { name: 'Size', options: ['S', 'M', 'L', 'XL'] },
          { name: 'Color', options: ['Black', 'White', 'Gray', 'Navy'] }
        ],
        tags: ['organic', 'cotton', 'sustainable', 'casual']
      },
      {
        name: 'Portable Phone Charger',
        description: 'Fast-charging portable battery pack with 10,000mAh capacity and dual USB ports.',
        price: 39.99,
        category: 'Electronics',
        vendor: vendor._id,
        stock: 75,
        tags: ['charger', 'portable', 'battery', 'mobile'],
        isFeatured: true
      },
      {
        name: 'Yoga Mat Premium',
        description: 'Non-slip premium yoga mat made from eco-friendly materials, perfect for all yoga styles.',
        price: 49.99,
        category: 'Sports',
        vendor: vendor._id,
        stock: 40,
        variants: [
          { name: 'Color', options: ['Purple', 'Blue', 'Green', 'Pink'] },
          { name: 'Thickness', options: ['4mm', '6mm', '8mm'] }
        ],
        tags: ['yoga', 'fitness', 'exercise', 'eco-friendly']
      },
      {
        name: 'Coffee Maker Deluxe',
        description: 'Programmable coffee maker with built-in grinder and thermal carafe for perfect coffee.',
        price: 149.99,
        category: 'Home & Garden',
        vendor: vendor._id,
        stock: 25,
        tags: ['coffee', 'kitchen', 'appliance', 'programmable']
      },
      {
        name: 'LED Desk Lamp',
        description: 'Adjustable LED desk lamp with touch controls and USB charging port.',
        price: 59.99,
        category: 'Home & Garden',
        vendor: vendor._id,
        stock: 60,
        variants: [
          { name: 'Color', options: ['Black', 'White', 'Silver'] }
        ],
        tags: ['LED', 'desk', 'lamp', 'adjustable', 'USB']
      },
      {
        name: 'Bestseller Novel Collection',
        description: 'Collection of 5 bestselling novels from award-winning authors.',
        price: 79.99,
        category: 'Books',
        vendor: vendor._id,
        stock: 35,
        tags: ['books', 'novels', 'bestseller', 'collection', 'reading']
      }
    ];

    // Check if products already exist
    const existingProducts = await Product.countDocuments();
    if (existingProducts === 0) {
      await Product.insertMany(sampleProducts);
      console.log('Sample products created');
    } else {
      console.log('Products already exist in database');
    }

    // Create sample customer
    let customer = await User.findOne({ email: 'customer@example.com' });
    if (!customer) {
      customer = new User({
        name: 'Jane Doe',
        email: 'customer@example.com',
        password: 'customer123',
        role: 'customer',
        isVerified: true,
        address: {
          street: '123 Main St',
          city: 'Anytown',
          state: 'CA',
          zipCode: '12345',
          country: 'USA'
        },
        phone: '+1-555-0123'
      });
      await customer.save();
      console.log('Sample customer created');
    }

    console.log('\n=== Sample Data Created Successfully ===');
    console.log('Vendor Login: vendor@example.com / vendor123');
    console.log('Customer Login: customer@example.com / customer123');
    console.log('Admin Login: admin@marketplace.com / admin123');
    console.log('\nYou can now test the application with sample data!');

    process.exit(0);
  } catch (error) {
    console.error('Error creating sample data:', error);
    process.exit(1);
  }
};

sampleData();