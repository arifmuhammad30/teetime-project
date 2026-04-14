const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const authMiddleware = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Setup multer (sama seperti sebelumnya)
const uploadDir = 'uploads/bukti';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'bukti-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }
});

// Auth middleware untuk semua route
router.use(authMiddleware.verifyToken);

// Route user
router.post('/', bookingController.createBooking);
router.get('/', bookingController.getUserBookings);
router.get('/:id', bookingController.getBookingById);
router.get('/kode/:kode', bookingController.getBookingByKode);
router.put('/:id/confirm-payment', bookingController.confirmPayment);
router.delete('/:id', bookingController.cancelBooking);
router.post('/:id/upload-bukti', upload.single('bukti_pembayaran'), bookingController.uploadBuktiPembayaran);

// ==================== ROUTE PETUGAS ====================
// (Tambahkan middleware role jika perlu, misal: authorizePetugas)
router.put('/petugas/bookings/:id/approve', bookingController.approveBookingByPetugas);
router.put('/petugas/bookings/:id/reject', bookingController.rejectBookingByPetugas);

module.exports = router;