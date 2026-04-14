const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');

// Semua route notifikasi memerlukan autentikasi
router.get('/', authMiddleware.verifyToken, notificationController.getNotifications);
router.put('/:id/read', authMiddleware.verifyToken, notificationController.markAsRead);
router.put('/read-all', authMiddleware.verifyToken, notificationController.markAllRead);

module.exports = router;