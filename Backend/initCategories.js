const mongoose = require('mongoose');
const Category = require('./models/Category');
require('dotenv').config();

const categories = [
  { name: 'Electronics', description: 'Electronic devices and gadgets', sortOrder: 1 },
  { name: 'Clothing', description: 'Fashion and apparel', sortOrder: 2 },
  { name: 'Home & Garden', description: 'Home improvement and garden supplies', sortOrder: 3 },
  { name: 'Sports', description: 'Sports equipment and accessories', sortOrder: 4 },
  { name: 'Books', description: 'Books and educational materials', sortOrder: 5 },
  { name: 'Health & Beauty', description: 'Health and beauty products', sortOrder: 6 }
];

async function initCategories() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing categories
    await Category.deleteMany({});
    console.log('Cleared existing categories');

    // Insert new categories
    await Category.insertMany(categories);
    console.log('Categories initialized successfully');

    process.exit(0);
  } catch (error) {
    console.error('Error initializing categories:', error);
    process.exit(1);
  }
}

initCategories();