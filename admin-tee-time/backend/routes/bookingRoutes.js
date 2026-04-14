const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const authenticateToken = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/roleMiddleware');

// Semua route di bawah ini membutuhkan autentikasi dan role admin
router.use(authenticateToken, isAdmin);

router.get('/active-count', bookingController.getActiveBookings);
router.get('/monthly-revenue', bookingController.getMonthlyRevenue);

// GET semua bookings
router.get('/', bookingController.getAllBookings);

// GET statistik booking
router.get('/stats', bookingController.getBookingStats);

// GET booking hari ini
router.get('/today', bookingController.getTodayBookings);

// GET booking berdasarkan status
router.get('/status/:status', bookingController.getBookingsByStatus);

// GET detail booking
router.get('/:id', bookingController.getBookingById);

module.exports = router;