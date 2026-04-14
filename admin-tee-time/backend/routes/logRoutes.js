const express = require('express');
const router = express.Router();
const { getLogs } = require('../controllers/logController');
const authenticateToken = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/roleMiddleware');

// ✅ PASTIKAN INI
router.get('/', authenticateToken, isAdmin, getLogs);

module.exports = router;