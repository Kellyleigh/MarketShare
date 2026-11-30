const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const sendOrderConfirmation = async (customerEmail, orderData) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: customerEmail,
        subject: `Order Confirmation - #${orderData.orderNumber}`,
        html: `
            <h2>Order Confirmed!</h2>
            <p>Thank you for your order. Your order #${orderData.orderNumber} has been confirmed.</p>
            <p><strong>Total Amount:</strong> R${orderData.totalAmount.toFixed(2)}</p>
            <p><strong>Order Date:</strong> ${new Date(orderData.createdAt).toLocaleDateString()}</p>
            <h3>Items:</h3>
            <ul>
                ${orderData.items.map(item => `
                    <li>${item.product.name} - Qty: ${item.quantity} - R${(item.price * item.quantity).toFixed(2)}</li>
                `).join('')}
            </ul>
            <p>We'll send you another email when your order ships.</p>
        `
    };
    
    await transporter.sendMail(mailOptions);
};

const sendShippingUpdate = async (customerEmail, orderData, status) => {
    const statusMessages = {
        processing: 'Your order is being processed',
        shipped: 'Your order has been shipped',
        delivered: 'Your order has been delivered'
    };
    
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: customerEmail,
        subject: `Order Update - #${orderData.orderNumber}`,
        html: `
            <h2>Order Status Update</h2>
            <p><strong>Order #${orderData.orderNumber}</strong></p>
            <p>${statusMessages[status]}</p>
            <p><strong>Status:</strong> ${status.toUpperCase()}</p>
            <p><strong>Order Total:</strong> R${orderData.totalAmount.toFixed(2)}</p>
            ${status === 'delivered' ? '<p>Thank you for shopping with us!</p>' : ''}
        `
    };
    
    await transporter.sendMail(mailOptions);
};

const sendVendorApproval = async (vendorEmail, vendorName, isApproved) => {
    const subject = isApproved ? 'Vendor Application Approved' : 'Vendor Application Status';
    const message = isApproved 
        ? 'Congratulations! Your vendor application has been approved. You can now access your vendor dashboard.'
        : 'Thank you for your interest. Your vendor application is currently under review.';
    
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: vendorEmail,
        subject: subject,
        html: `
            <h2>Vendor Application Update</h2>
            <p>Dear ${vendorName},</p>
            <p>${message}</p>
            ${isApproved ? '<p>You can now log in and start managing your products.</p>' : ''}
            <p>Best regards,<br>Marketplace Team</p>
        `
    };
    
    await transporter.sendMail(mailOptions);
};

const sendRegistrationConfirmation = async (userEmail, userName) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: userEmail,
        subject: 'Welcome to Our Marketplace',
        html: `
            <h2>Welcome ${userName}!</h2>
            <p>Thank you for registering with our marketplace.</p>
            <p>Your account has been created successfully.</p>
            <p>You can now browse products and place orders.</p>
            <p>Happy shopping!</p>
        `
    };
    
    await transporter.sendMail(mailOptions);
};

module.exports = {
    sendOrderConfirmation,
    sendShippingUpdate,
    sendVendorApproval,
    sendRegistrationConfirmation
};