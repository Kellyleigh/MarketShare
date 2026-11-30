const fs = require('fs');
const path = require('path');

// Test if uploads directory is writable
const uploadsDir = path.join(__dirname, 'uploads');

try {
    // Check if directory exists
    if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
        console.log('✅ Created uploads directory');
    } else {
        console.log('✅ Uploads directory exists');
    }
    
    // Test write permissions
    const testFile = path.join(uploadsDir, 'test.txt');
    fs.writeFileSync(testFile, 'test');
    fs.unlinkSync(testFile);
    console.log('✅ Uploads directory is writable');
    
    // Check existing files
    const files = fs.readdirSync(uploadsDir);
    console.log(`📁 Found ${files.length} files in uploads directory`);
    
} catch (error) {
    console.error('❌ Upload directory test failed:', error.message);
}