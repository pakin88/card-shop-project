const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const handleProfileUpload = (req, res, next) => {
    upload.single('profile_image')(req, res, (err) => {
        if (err) {
            return res.status(400).json({ message: err.message || 'อัปโหลดรูปโปรไฟล์ไม่สำเร็จ' });
        }
        next();
    });
};

router.post('/register', authController.register); 
router.post('/login', authController.login);
router.get('/profile', verifyToken, authController.getProfile);
router.put('/profile', verifyToken, handleProfileUpload, authController.updateProfile);

module.exports = router;