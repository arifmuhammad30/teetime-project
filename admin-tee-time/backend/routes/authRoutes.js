const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticateToken = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/roleMiddleware');

// Public routes
router.post('/login', authController.login);

// Protected routes
router.get('/verify', authenticateToken, isAdmin, authController.verify);
router.post('/logout', authenticateToken, isAdmin, authController.logout);

module.exports = router;