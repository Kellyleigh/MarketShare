const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { auth } = require('../middleware/auth');
const Order = require('../models/Order');

// Create payment intent
router.post('/create-payment-intent', auth, async (req, res) => {
    try {
        const { amount, currency = 'zar' } = req.body;

        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Convert to cents
            currency,
            metadata: {
                userId: req.user.id
            }
        });

        res.json({
            clientSecret: paymentIntent.client_secret
        });
    } catch (error) {
        console.error('Payment intent creation error:', error);
        res.status(500).json({ message: 'Error creating payment intent' });
    }
});

// Confirm payment and create order
router.post('/confirm-payment', auth, async (req, res) => {
    try {
        const { paymentIntentId, orderData } = req.body;

        // Verify payment with Stripe
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        
        if (paymentIntent.status !== 'succeeded') {
            return res.status(400).json({ message: 'Payment not completed' });
        }

        // Create order with payment confirmation
        const orderItems = orderData.items.map(item => ({
            ...item,
            price: item.price,
            total: item.price * item.quantity
        }));

        const totalAmount = orderItems.reduce((sum, item) => sum + item.total, 0);

        const order = new Order({
            customer: req.user.id,
            items: orderItems,
            totalAmount,
            shippingAddress: orderData.shippingAddress,
            paymentId: paymentIntentId,
            paymentStatus: 'completed',
            status: 'pending'
        });

        await order.save();
        await order.populate('items.product customer');

        res.json({
            success: true,
            order: {
                _id: order._id,
                orderNumber: order.orderNumber,
                totalAmount: order.totalAmount,
                status: order.status
            }
        });
    } catch (error) {
        console.error('Payment confirmation error:', error);
        res.status(500).json({ message: 'Error confirming payment' });
    }
});

module.exports = router;