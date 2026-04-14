// routes/bookingRoutes.js
const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { verifyToken } = require('../middleware/authMiddleware');
const { verifyPetugas } = require('../middleware/petugasMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Konfigurasi multer - PERBAIKI PATH
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Ini path yang benar: backend/uploads/bukti
        const dir = path.join(__dirname, '..', 'uploads', 'bukti');
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            console.log('📁 Folder uploads/bukti dibuat:', dir);
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'bukti-' + unique + ext);
    }
});

const upload = multer({ 
    storage: storage, 
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// Semua route butuh autentikasi petugas
router.use(verifyToken);
router.use(verifyPetugas);

// Route untuk upload bukti
router.post('/bookings/:id/upload-bukti', upload.single('bukti_pembayaran'), bookingController.uploadBuktiPembayaran);

// Route yang sudah ada...
router.get('/dashboard/stats', bookingController.getDashboardStats);
router.get('/bookings/pending', bookingController.getPendingBookings);
router.get('/bookings/all', bookingController.getAllBookings);
router.get('/bookings/:id', bookingController.getBookingById);
router.put('/bookings/:id/approve', bookingController.approveBooking);
router.put('/bookings/:id/reject', bookingController.rejectBooking);

module.exports = router;