const express = require('express');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Simple multer setup for testing
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, 'test-' + Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }
});

// Test upload endpoint
router.post('/upload', upload.array('images', 5), (req, res) => {
  try {
    console.log('Files received:', req.files);
    console.log('Body:', req.body);
    
    res.json({
      message: 'Upload test successful',
      files: req.files ? req.files.map(f => f.filename) : [],
      body: req.body
    });
  } catch (error) {
    console.error('Upload test error:', error);
    res.status(500).json({ message: 'Upload test failed', error: error.message });
  }
});

module.exports = router;