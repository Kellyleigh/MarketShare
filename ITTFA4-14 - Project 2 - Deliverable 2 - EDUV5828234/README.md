# Multi-Vendor Marketplace

A comprehensive multi-vendor marketplace web application built with Node.js, Express, MongoDB, and vanilla JavaScript. Features a modern black and white theme with responsive design for desktop, tablet, and mobile devices.

## Live Website

**Website URL:** [http://localhost:5000](http://localhost:5000)

## Features

### Customer Features
- User registration and login with email verification
- Browse products by category with search and filters
- Product details with reviews and ratings
- Shopping cart and checkout process
- Order tracking and history
- Responsive design for all devices

### Vendor Features
- Vendor registration with admin approval
- Vendor dashboard with sales analytics
- Product management (add, edit, delete)
- Order management and fulfillment
- Store profile customization
- Commission tracking

### Admin Features
- Admin dashboard with comprehensive analytics
- User and vendor management
- Product approval and moderation
- Order monitoring
- Platform-wide settings control
- Revenue and commission tracking

## Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Authentication:** JWT with email verification
- **File Upload:** Multer
- **Email:** Nodemailer
- **Payment:** Stripe integration ready
- **Responsive:** Mobile-first design

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- Git

## Installation & Setup

### 1. Download zipped folder
```bash
Open folder in VSCode 
```

### 2. Install Backend Dependencies
```bash
cd Backend
npm install
```

### 3. Environment Configuration
Create a `.env` file in the Backend directory with the following variables if not already created:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/marketplace
JWT_SECRET=your_jwt_secret_key_here_change_this_in_production
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=marketsharead@gmail.com
EMAIL_PASS=smzf psur lcbo zliv
STRIPE_SECRET_KEY=your_stripe_secret_key
ADMIN_EMAIL=admin@marketplace.com
ADMIN_PASSWORD=admin123
FRONTEND_URL=http://localhost:5000
```

### 4. Database Setup
Make sure MongoDB is running on your system (it's easiest if you have the MongoDB extension for VSCode installed):
```bash
# Windows
net start MongoDB

# macOS/Linux
sudo systemctl start mongod
```
connection string for marketshare: mongodb://localhost:27017/marketshare

### 5. Start the Application
```bash
# From the Backend directory
npm start

# For development with auto-reload
npm run dev
```

### 6. Access the Application
Open your browser and navigate to: **http://localhost:5000**

## Default Admin Account

- **Email:** admin@marketplace.com
- **Password:** admin123

## Default Vendor Account

- **Email:** vendor@example.com
- **Password:** vendor123

## Default Customer Account

- **Email:** customer@example.com
- **Password:** customer123

## Responsive Design

The application is fully responsive and optimized for:
- **Desktop:** 1200px and above
- **Tablet:** 768px - 1199px
- **Mobile:** 320px - 767px

## Theme

Modern black and white theme with:
- Clean, minimalist design
- High contrast for accessibility
- Smooth animations and transitions
- Professional appearance

## Email Configuration

For email verification to work, configure your email settings:

1. **Gmail Setup:**
   - Enable 2-factor authentication
   - Generate an app password
   - Use the app password in EMAIL_PASS

2. **Other Email Providers:**
   - Update EMAIL_HOST and EMAIL_PORT accordingly
   - Ensure SMTP is enabled

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Email verification
- Role-based access control
- Input validation and sanitization
- CORS protection

## Database Schema

### Users Collection
- Customer accounts
- Vendor accounts with approval status
- Admin accounts
- Profile information and preferences

### Products Collection
- Product details and images
- Vendor association
- Stock management
- Categories and tags

### Orders Collection
- Multi-vendor order support
- Order status tracking
- Payment information
- Shipping details

### Reviews Collection
- Product ratings and comments
- Verified purchase reviews
- Customer feedback

## 🛒 Order Flow

1. **Customer places order** with products from multiple vendors
2. **System splits order** by vendor automatically
3. **Each vendor manages** their portion of the order
4. **Status updates** are tracked per vendor
5. **Payment is processed** and split according to commission rates

## Payment Integration

The application is ready for Stripe integration:
- Add your Stripe keys to the environment
- Uncomment payment processing code
- Configure webhooks for payment confirmations

## Deployment

### Production Checklist
- [ ] Change JWT_SECRET to a secure random string
- [ ] Update admin credentials
- [ ] Configure production MongoDB URI
- [ ] Set up email service
- [ ] Configure Stripe for payments
- [ ] Set up SSL certificate
- [ ] Configure environment variables
- [ ] Set up monitoring and logging

### Recommended Hosting
- **Backend:** Heroku, DigitalOcean, AWS
- **Database:** MongoDB Atlas
- **Frontend:** Served by Express (included)

## Project Structure

```
marketplace/
├── Backend/
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── middleware/      # Authentication & validation
│   ├── uploads/         # File uploads
│   └── server.js        # Main server file
├── Frontend/
│   ├── src/
│   │   ├── css/         # Stylesheets
│   │   └── js/          # JavaScript files
│   └── index.html       # Main HTML file
└── README.md
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check connection string in .env

2. **Email Verification Not Working**
   - Verify email credentials
   - Check spam folder
   - Ensure app password is used for Gmail

3. **File Upload Issues**
   - Check uploads directory permissions
   - Verify file size limits

4. **Port Already in Use**
   - Change PORT in .env file
   - Kill existing processes on port 5000

## Support

For technical support or questions:
- Check the troubleshooting section
- Review the code comments
- Ensure all dependencies are installed
- Verify environment configuration

## Updates & Maintenance

- Regularly update dependencies
- Monitor security vulnerabilities
- Backup database regularly
- Review and update admin credentials
- Monitor application performance

---
