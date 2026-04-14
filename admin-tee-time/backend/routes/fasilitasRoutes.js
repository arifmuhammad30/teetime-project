const express = require('express');
const router = express.Router();
const fasilitasController = require('../controllers/fasilitasController');
const authenticateToken = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/roleMiddleware');

// Semua route di bawah ini membutuhkan autentikasi dan role admin
router.use(authenticateToken, isAdmin);

router.get('/total', fasilitasController.getTotalLapang);

// CRUD Fasilitas
router.get('/', fasilitasController.getAllFasilitas);
router.get('/stats', fasilitasController.getFasilitasStats);
router.get('/:id', fasilitasController.getFasilitasById);
router.post('/', fasilitasController.createFasilitas);
router.put('/:id', fasilitasController.updateFasilitas);
router.delete('/:id', fasilitasController.deleteFasilitas);
router.patch('/:id/status', fasilitasController.updateStatusFasilitas);

module.exports = router;