const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const authMiddleware = require('../middleware/authMiddleware');

// Semua route di bawah ini membutuhkan autentikasi
router.use(authMiddleware);

// GET profile user yang login
router.get('/', profileController.getProfile);

// UPDATE profile user
router.put('/', profileController.updateProfile);

module.exports = router;