const express = require('express');
const router = express.Router();
const Settings = require('../models/Settings');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Get platform settings
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
    try {
        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings();
            await settings.save();
        }
        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching settings', error: error.message });
    }
});

// Add category
router.post('/categories', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { category } = req.body;
        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings();
        }
        
        if (!settings.categories.includes(category)) {
            settings.categories.push(category);
            await settings.save();
        }
        
        res.json({ message: 'Category added successfully', categories: settings.categories });
    } catch (error) {
        res.status(500).json({ message: 'Error adding category', error: error.message });
    }
});

// Remove category
router.delete('/categories', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { category } = req.body;
        let settings = await Settings.findOne();
        if (!settings) {
            return res.status(404).json({ message: 'Settings not found' });
        }
        
        settings.categories = settings.categories.filter(cat => cat !== category);
        await settings.save();
        
        res.json({ message: 'Category removed successfully', categories: settings.categories });
    } catch (error) {
        res.status(500).json({ message: 'Error removing category', error: error.message });
    }
});

// Update commission rate
router.put('/commission', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { commissionRate } = req.body;
        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings();
        }
        
        settings.commissionRate = commissionRate;
        await settings.save();
        
        res.json({ message: 'Commission rate updated successfully', commissionRate: settings.commissionRate });
    } catch (error) {
        res.status(500).json({ message: 'Error updating commission rate', error: error.message });
    }
});

// Update policies
router.put('/policies', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { termsOfService, privacyPolicy, returnPolicy } = req.body;
        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings();
        }
        
        if (termsOfService !== undefined) settings.termsOfService = termsOfService;
        if (privacyPolicy !== undefined) settings.privacyPolicy = privacyPolicy;
        if (returnPolicy !== undefined) settings.returnPolicy = returnPolicy;
        
        await settings.save();
        
        res.json({ message: 'Policies updated successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error updating policies', error: error.message });
    }
});

module.exports = router;