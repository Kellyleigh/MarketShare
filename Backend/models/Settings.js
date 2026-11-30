const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
    categories: {
        type: [String],
        default: ['Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Books', 'Beauty']
    },
    commissionRate: {
        type: Number,
        default: 10,
        min: 0,
        max: 100
    },
    termsOfService: {
        type: String,
        default: ''
    },
    privacyPolicy: {
        type: String,
        default: ''
    },
    returnPolicy: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Settings', settingsSchema);