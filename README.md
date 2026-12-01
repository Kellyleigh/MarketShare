# MarketShare — Multi-Vendor E-Commerce Platform

A full-stack, multi-vendor marketplace built with **HTML, CSS, JavaScript, Node.js, Express and MongoDB**. MarketShare provides a shared online shopping platform where customers can browse products, vendors can manage their stores, and administrators can oversee marketplace activity.

The application includes a browser-based storefront, role-based dashboards, product and order management, user authentication, image uploads, email notifications and Stripe payment integration.

## ✨ Features

### Customer experience
- Register and log in as a customer.
- Email verification during registration.
- Browse products and product categories.
- Search and filter products.
- View product details, vendor information and reviews.
- Add products to a shopping cart and update quantities.
- Manage profile information.
- View order history and order status.
- Submit product reviews.

### Vendor experience
- Register as a vendor and create a business profile.
- Vendor accounts require administrator approval.
- Manage store information and upload a store logo.
- Add, edit and manage product listings.
- Upload product images.
- Manage product stock and variants.
- View vendor orders and update order-item statuses.
- Access sales and product statistics.

### Administrator experience
- View marketplace statistics and recent orders.
- Manage customers, vendors and administrators.
- Review and approve vendor registrations.
- Manage products, orders and categories.
- View sales and marketplace activity.
- Configure marketplace settings, commission rates and policies.

### Platform capabilities
- Role-based access control for customers, vendors and administrators.
- Password hashing with bcrypt.
- JSON Web Token (JWT) authentication.
- MongoDB data storage through Mongoose.
- Product and vendor image uploads using Multer.
- Email notifications using Nodemailer.
- Stripe payment-intent integration.
- Responsive browser-based interface.

## 🛠️ Technology stack

| Area | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| File uploads | Multer |
| Email | Nodemailer |
| Payments | Stripe |
| Validation | express-validator |

## 📁 Project structure

```text
MarketShare/
├── Backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── uploads/
│   ├── initAdmin.js
│   ├── initCategories.js
│   ├── sampleData.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── Frontend/
│   ├── src/
│   │   ├── css/
│   │   └── js/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── profile.html
│   └── verify-email.html
├── ITTFA4-14 - Project 2 - Deliverable 2 - EDUV5828234/
│   └── README.md
├── QUICK_START.md
├── USER_MANUAL.md
├── ITTFA4-14 – Project 2– Deliverable 1 – EDUV5828234.pdf
├── ITTFA4-14 – Project 2– Deliverable 2 – EDUV5828234.pdf
└── README.md
```

The backend serves the frontend files, so the application can be run from the Node.js server without a separate frontend development server.

## 🚀 Getting started

### Prerequisites

Install the following before running the application:

- [Node.js](https://nodejs.org/) (version 14 or later, as specified in the project's quick-start guide).
- npm (included with Node.js).
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) or a MongoDB Atlas database.
- A Stripe account and API keys if you want to test payment functionality.
- SMTP email credentials if you want to test email notifications and verification.

### 1. Clone the repository

```bash
git clone https://github.com/Kellyleigh/MarketShare.git
cd MarketShare
```

### 2. Install backend dependencies

```bash
cd Backend
npm install
```

### 3. Configure environment variables

Create a local `.env` file inside the `Backend` directory using `.env.example` as a template.

For macOS/Linux:

```bash
cp .env.example .env
```

For Windows Command Prompt:

```cmd
copy .env.example .env
```

Update the values in `Backend/.env` for your environment:

| Variable | Purpose |
|---|---|
| `PORT` | Server port (defaults to 5000). |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_SECRET` | Secret used to sign authentication tokens. |
| `EMAIL_HOST` | SMTP server hostname. |
| `EMAIL_PORT` | SMTP server port. |
| `EMAIL_USER` | Email account used to send notifications. |
| `EMAIL_PASS` | Email account or app password. |
| `STRIPE_SECRET_KEY` | Stripe secret API key. |
| `ADMIN_EMAIL` | Email address for the initial administrator. |
| `ADMIN_PASSWORD` | Password for the initial administrator. |
| `FRONTEND_URL` | Application URL. |

**Important:** Use your own strong secrets and credentials. Never commit `.env` files, API keys, passwords or database credentials to GitHub.

### 4. Start MongoDB

If you are using a local MongoDB installation, make sure the MongoDB service is running.

Alternatively, configure `MONGODB_URI` with your MongoDB Atlas connection string.

### 5. Initialise the application data

The backend provides scripts for creating an administrator, initial categories and sample products.

Run the scripts individually when appropriate:

```bash
npm run init-admin
npm run init-categories
npm run sample-data
```

**Database warning:** `initCategories.js` clears the existing categories before inserting its initial category list. Only run it against a new or disposable database unless you intend to replace those categories.

The administrator initialisation script also creates demo accounts when it creates a new administrator. Treat any included demo credentials as development-only and change them before using the application in a shared environment.

### 6. Run the application

From the `Backend` directory:

```bash
npm start
```

For development with automatic restarts:

```bash
npm run dev
```

### 7. Open MarketShare

Visit:

```text
http://localhost:5000
```

The Express server serves the frontend and handles the application's API requests.

## 💳 Payment configuration

MarketShare includes Stripe payment-intent functionality.

To configure it:

1. Add your Stripe secret key to `Backend/.env`.
2. Configure the Stripe publishable key used by the frontend checkout script.
3. Use Stripe test keys while developing.
4. Test payment and order creation with Stripe's test environment before considering a live deployment.

The backend payment route defaults to ZAR when no currency is supplied. Payment functionality should not be considered production-ready until the complete checkout flow has been configured and tested.

## 📚 Additional documentation

The repository also contains guides for using and setting up the application:

- [`QUICK_START.md`](QUICK_START.md) — a shorter installation and testing guide.
- [`USER_MANUAL.md`](USER_MANUAL.md) — customer, vendor and administrator workflows.
- [`Deliverable 2 README`](ITTFA4-14%20-%20Project%202%20-%20Deliverable%202%20-%20EDUV5828234/README.md) — supporting project documentation.

## 🔐 Security and deployment notes

Before deploying or sharing the project publicly:

- Remove `Backend/.env` from Git tracking and add it to `.gitignore`.
- Rotate any credentials or API keys that were previously committed.
- Replace example and default passwords with strong, unique credentials.
- Keep Stripe secret keys on the backend only.
- Configure production email and database credentials securely.
- Review authentication, authorisation, payment and order-handling flows.
- Avoid committing `node_modules`; install dependencies using `npm install`.
- Review uploaded files and remove unnecessary test or duplicate uploads.

## 🔭 Potential future improvements

- Add automated tests for authentication, orders and payment workflows.
- Improve checkout validation and payment reconciliation.
- Add persistent audit logs for administrator actions.
- Improve image storage and management.
- Add deployment instructions and production configuration.
- Improve API documentation and error handling.
- Add a dedicated `.gitignore` and keep generated dependencies out of version control.

## 👩‍💻 Author

**Kelly-Leigh England(Fourie)**  
GitHub: [@Kellyleigh](https://github.com/Kellyleigh)

---

*MarketShare — a multi-vendor marketplace project demonstrating full-stack web development, database integration and role-based application design.*
