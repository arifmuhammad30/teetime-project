const express = require('express');
const router = express.Router();
const fasilitasController = require('../controllers/fasilitasController');

// GET semua fasilitas
router.get('/', fasilitasController.getAllFasilitas);

// GET fasilitas by ID
router.get('/:id', fasilitasController.getFasilitasById);

// POST cek ketersediaan
router.post('/check-availability', fasilitasController.checkAvailability);

module.exports = router;