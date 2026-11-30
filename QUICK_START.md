# Quick Start Guide

## Get Started in 5 Minutes

### 1. Prerequisites
- Install [Node.js](https://nodejs.org/) (v14+)
- Install [MongoDB](https://www.mongodb.com/try/download/community) or use MongoDB Atlas

### 2. Setup Database
```bash
# Start MongoDB (Windows)
net start MongoDB

# Or start MongoDB (macOS/Linux)
sudo systemctl start mongod
```

### 3. Install & Run
```bash
# Navigate to Backend folder
cd Backend

# Install dependencies
npm install

# Initialize admin user
npm run init-admin

# Start the server
npm start
```

### 4. Access the Application
Open your browser and go to: **http://localhost:5000**

### 5. Login Credentials

**Admin Login:**
- Email: `admin@marketplace.com`
- Password: `admin123`

**Test the Application:**
1. Register as a customer or vendor
2. Browse products (some sample data will be available)
3. Test the shopping cart and checkout
4. Access the appropriate dashboard based on your role

### 6. Email Configuration
To enable email verification, update the `.env` file with your email settings:
```env
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

## Key Features to Test

### As a Customer:
-  Register and verify email
-  Browse and search products
-  Add items to cart
-  Complete checkout process
-  View order history

### As a Vendor:
-  Register for vendor account
-  Wait for admin approval
-  Add and manage products
-  Process orders
-  View sales analytics

### As an Admin:
-  Approve vendor registrations
-  Manage all users and products
-  Monitor orders and sales
-  Access comprehensive analytics

## Mobile Testing
The application is fully responsive. Test on:
- Desktop browser
- Mobile browser (Chrome DevTools device simulation)
- Tablet view

## Troubleshooting

**Port 5000 in use?**
```bash
# Change port in .env file
PORT=3000
```

**MongoDB not connecting?**
```bash
# Check if MongoDB is running
mongosh
```

**Need help?** Check the main README.md for detailed instructions.

---
