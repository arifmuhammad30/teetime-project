const db = require('../config/db');
const Booking = require('../models/bookingModel');
const path = require('path');
const fs = require('fs');
const Notification = require('../models/notificationModel');
const logActivity = require('../utils/logger');

const bookingController = {
    // Get ALL bookings (untuk verifikasi)
    getAllBookings: async (req, res) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    b.*,
                    u.name as user_name,
                    u.email as user_email,
                    f.nama_lapangan as fasilitas_nama,
                    f.harga_per_jam
                FROM bookings b
                LEFT JOIN users u ON b.id_user = u.id
                LEFT JOIN fasilitas f ON b.id_fasilitas = f.id
                ORDER BY 
                    CASE 
                        WHEN b.status_booking = 'pending' THEN 1
                        WHEN b.status_booking = 'disetujui' THEN 2
                        ELSE 3
                    END,
                    b.created_at DESC
            `);
            
            res.json({ success: true, data: rows });
        } catch (error) {
            console.error('Get all bookings error:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // Get pending bookings
    getPendingBookings: async (req, res) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    b.*,
                    u.name as user_name,
                    u.email as user_email,
                    f.nama_lapangan as fasilitas_nama,
                    f.harga_per_jam
                FROM bookings b
                LEFT JOIN users u ON b.id_user = u.id
                LEFT JOIN fasilitas f ON b.id_fasilitas = f.id
                WHERE b.status_booking = 'pending' 
                   OR b.status_pembayaran = 'menunggu_verifikasi'
                ORDER BY b.created_at DESC
            `);
            
            res.json({ success: true, data: rows });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // Get dashboard stats
    getDashboardStats: async (req, res) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    COUNT(CASE WHEN status_booking = 'pending' THEN 1 END) as pending_count,
                    COUNT(CASE WHEN status_booking = 'disetujui' AND DATE(created_at) = CURDATE() THEN 1 END) as approved_count,
                    COUNT(CASE WHEN status_booking = 'ditolak' AND DATE(created_at) = CURDATE() THEN 1 END) as rejected_count,
                    COUNT(CASE WHEN status_pembayaran = 'menunggu_verifikasi' THEN 1 END) as payment_pending_count
                FROM bookings
            `);
            
            res.json({ success: true, data: rows[0] });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // Get booking by ID (detail)
    getBookingById: async (req, res) => {
        try {
            const { id } = req.params;
            const booking = await Booking.getById(id);
            
            if (!booking) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Booking tidak ditemukan' 
                });
            }

            res.json({ 
                success: true, 
                data: booking 
            });
        } catch (error) {
            console.error('Get booking by id error:', error);
            res.status(500).json({ 
                success: false, 
                message: error.message 
            });
        }
    },

    // Approve booking
    approveBooking: async (req, res) => {
        try {
            const { id } = req.params;
            
            // Ambil data booking dulu sebelum update
            const [bookingRows] = await db.query(
                'SELECT id_user, kode_booking FROM bookings WHERE id = ?',
                [id]
            );
            
            if (!bookingRows || bookingRows.length === 0) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Booking tidak ditemukan' 
                });
            }
            
            const booking = bookingRows[0];
            
            // Update status booking
            await db.query(
                `UPDATE bookings 
                 SET status_booking = 'disetujui', 
                     status_pembayaran = 'lunas'
                 WHERE id = ?`,
                [id]
            );

            // 🔔 BUAT NOTIFIKASI
            try {
                await Notification.create(
                    booking.id_user,
                    id,
                    `✅ Booking ${booking.kode_booking} telah DISETUJUI oleh petugas.`,
                    'approved'
                );
                console.log('✅ Notifikasi approve terkirim ke user:', booking.id_user);
            } catch (notifError) {
                console.error('❌ Gagal kirim notifikasi approve:', notifError.message);
            }

            // ✅ LOG APPROVE
            try {
                logActivity(
                    req, 
                    req.user.id, 
                    req.user.role, 
                    'verify_booking', 
                    `Menyetujui booking ID ${id}`
                );
            } catch (err) {
                console.error('Gagal menyimpan log approve:', err.message);
            }

            res.json({ success: true, message: 'Booking disetujui' });
        } catch (error) {
            console.error('Error approve booking:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    },

    // Reject booking
    rejectBooking: async (req, res) => {
        try {
            const { id } = req.params;
            const { alasan_penolakan } = req.body;
            
            if (!alasan_penolakan) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Alasan penolakan harus diisi' 
                });
            }
            
            // Ambil data booking dulu sebelum update
            const [bookingRows] = await db.query(
                'SELECT id_user, kode_booking FROM bookings WHERE id = ?',
                [id]
            );
            
            if (!bookingRows || bookingRows.length === 0) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Booking tidak ditemukan' 
                });
            }
            
            const booking = bookingRows[0];
            
            // Update status booking
            await Booking.reject(id, alasan_penolakan);

            // 🔔 BUAT NOTIFIKASI
            try {
                await Notification.create(
                    booking.id_user,
                    id,
                    `❌ Booking ${booking.kode_booking} DITOLAK. Alasan: ${alasan_penolakan}`,
                    'rejected'
                );
                console.log('✅ Notifikasi reject terkirim ke user:', booking.id_user);
            } catch (notifError) {
                console.error('❌ Gagal kirim notifikasi reject:', notifError.message);
            }

            // ✅ LOG REJECT
            try {
                logActivity(
                    req, 
                    req.user.id, 
                    req.user.role, 
                    'verify_booking', 
                    `Menolak booking ID ${id} dengan alasan: ${alasan_penolakan}`
                );
            } catch (err) {
                console.error('Gagal menyimpan log reject:', err.message);
            }

            res.json({ 
                success: true, 
                message: 'Booking ditolak',
                data: { alasan_penolakan }
            });
        } catch (error) {
            console.error('Error reject booking:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    },

    uploadBuktiPembayaran: async (req, res) => {
        try {
            const { id } = req.params;
            const userId = req.user?.id;

            if (!req.file) {
                return res.status(400).json({ success: false, message: 'File bukti pembayaran tidak ditemukan' });
            }

            const booking = await Booking.getById(id);
            if (!booking) {
                fs.unlink(req.file.path, (err) => {});
                return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
            }

            const relativePath = `uploads/bukti/${path.basename(req.file.path)}`;
            const updated = await Booking.updateBuktiPembayaran(id, relativePath);

            if (!updated) {
                fs.unlink(req.file.path, (err) => {});
                return res.status(500).json({ success: false, message: 'Gagal menyimpan path bukti' });
            }

            res.json({
                success: true,
                message: 'Bukti pembayaran berhasil diupload',
                data: { file: relativePath, url: `http://localhost:${process.env.PORT || 5002}/${relativePath}` }
            });
        } catch (error) {
            console.error('Upload error:', error);
            if (req.file) fs.unlink(req.file.path, (err) => {});
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = bookingController;