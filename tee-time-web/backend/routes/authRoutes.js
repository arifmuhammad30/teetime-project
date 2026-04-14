// Routes untuk authentication
// nanti diimport di index.js

const express = require('express');
const router = express.Router();
const authController = require('./../controllers/authController'); // PERBAIKAN PATH
const authMiddleware = require('./../middleware/authMiddleware');

// @route   POST /api/register
// @desc    Register user baru
// @access  Public
router.post('/register', authController.register);

// @route   POST /api/login
// @desc    Login user
// @access  Public
router.post('/login', authController.login);

// @route   GET /api/profile
// @desc    Get user profile
// @access  Private (butuh token)
router.get('/profile', authMiddleware.verifyToken, authController.getProfile);

// @route   GET /api/check-auth
// @desc    Check jika user sudah login
// @access  Private (butuh token)
router.get('/check-auth', authMiddleware.verifyToken, (req, res) => {
    return res.json({
        success: true,
        message: 'User sudah login',
        user: req.user
    });
});

module.exports = router;