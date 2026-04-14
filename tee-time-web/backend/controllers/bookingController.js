// Controller untuk booking
const Booking = require('../models/bookingModel');
const Fasilitas = require('../models/fasilitasModel');
const Notification = require('../models/notificationModel');// <-- TAMBAHKAN
const logActivity = require('../utils/logger');

// Helper untuk generate kode booking
const generateKodeBooking = async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    
    const prefix = `TT-${year}${month}${day}`;
    
    const lastKode = await Booking.getLastKodeBooking();
    
    let sequence = 1;
    if (lastKode && lastKode.startsWith(prefix)) {
        const lastSeq = parseInt(lastKode.split('-')[2]) || 0;
        sequence = lastSeq + 1;
    }
    
    return `${prefix}-${String(sequence).padStart(3, '0')}`;
};

const bookingController = {
    // POST /api/bookings - Buat booking baru
    createBooking: async (req, res) => {
        try {
            const userId = req.user.id;
            const { id_fasilitas, tanggal, jam_mulai, jam_selesai } = req.body;
            
            if (!id_fasilitas || !tanggal || !jam_mulai || !jam_selesai) {
                return res.status(400).json({
                    success: false,
                    message: 'Semua field harus diisi'
                });
            }
            
            const today = new Date().toISOString().split('T')[0];
            if (tanggal < today) {
                return res.status(400).json({
                    success: false,
                    message: 'Tanggal tidak boleh di masa lalu'
                });
            }
            
            const fasilitas = await Fasilitas.getById(id_fasilitas);
            if (!fasilitas) {
                return res.status(404).json({
                    success: false,
                    message: 'Fasilitas tidak ditemukan'
                });
            }
            
            const isAvailable = await Fasilitas.checkAvailability(
                id_fasilitas, 
                tanggal, 
                jam_mulai, 
                jam_selesai
            );
            
            if (!isAvailable) {
                return res.status(400).json({
                    success: false,
                    message: 'Lapangan tidak tersedia pada jam tersebut'
                });
            }
            
            const total = await Booking.calculateTotal(id_fasilitas, jam_mulai, jam_selesai);
            const kode_booking = await generateKodeBooking();
            
            const bookingData = {
                id_user: userId,
                id_fasilitas,
                tanggal,
                jam_mulai,
                jam_selesai,
                kode_booking
            };
            
            const booking = await Booking.create(bookingData);

            // ✅ LOG ACTIVITY (AMAN)
            try {
                logActivity(
                    req, 
                    userId, 
                    req.user.role, 
                    'create_booking', 
                    `Booking lapangan ${id_fasilitas} pada ${tanggal} ${jam_mulai}-${jam_selesai}`
                );
            } catch (err) {
                console.error('Gagal menyimpan log create_booking:', err.message);
            }
            
            return res.status(201).json({
                success: true,
                message: 'Booking berhasil dibuat',
                data: {
                    ...booking,
                    nama_lapangan: fasilitas.nama_lapangan,
                    jenis: fasilitas.jenis,
                    harga_per_jam: fasilitas.harga_per_jam,
                    durasi: total.durasi,
                    total_harga: total.total_harga
                }
            });
            
        } catch (error) {
            console.error('Error creating booking:', error);
            return res.status(500).json({
                success: false,
                message: error.message || 'Terjadi kesalahan server'
            });
        }
    },

    // GET /api/bookings/kode/:kode - Ambil booking by kode
    getBookingByKode: async (req, res) => {
        try {
            const { kode } = req.params;
            const userId = req.user.id;
            
            console.log('🎯 getBookingByKode called with:', { kode, userId });
            
            if (!kode || !kode.startsWith('TT-')) {
                return res.status(400).json({
                    success: false,
                    message: 'Format kode booking tidak valid'
                });
            }
            
            const booking = await Booking.getByKodeBooking(kode, userId);
            
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Booking tidak ditemukan'
                });
            }
            
            const total = await Booking.calculateTotal(
                booking.id_fasilitas,
                booking.jam_mulai,
                booking.jam_selesai
            );
            
            return res.json({
                success: true,
                message: 'Booking ditemukan',
                data: {
                    ...booking,
                    durasi: total.durasi,
                    total_harga: total.total_harga
                }
            });
        } catch (error) {
            console.error('❌ Error getting booking by kode:', error);
            return res.status(500).json({
                success: false,
                message: error.message || 'Terjadi kesalahan server'
            });
        }
    },

    // GET /api/bookings - Ambil semua booking user
    getUserBookings: async (req, res) => {
        try {
            const userId = req.user.id;
            const bookings = await Booking.getByUserId(userId);
            
            const bookingsWithTotal = await Promise.all(
                bookings.map(async (booking) => {
                    try {
                        const total = await Booking.calculateTotal(
                            booking.id_fasilitas,
                            booking.jam_mulai,
                            booking.jam_selesai
                        );
                        return {
                            ...booking,
                            durasi: total.durasi,
                            total_harga: total.total_harga
                        };
                    } catch (error) {
                        console.error(`Error calculating total for booking ${booking.id}:`, error);
                        return {
                            ...booking,
                            durasi: 0,
                            total_harga: 0
                        };
                    }
                })
            );
            
            return res.json({
                success: true,
                data: bookingsWithTotal
            });
        } catch (error) {
            console.error('Error getting user bookings:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    },

    // GET /api/bookings/:id - Ambil booking by ID
    getBookingById: async (req, res) => {
        try {
            const { id } = req.params;
            const userId = req.user.id;
            
            const booking = await Booking.getById(id, userId);
            
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Booking tidak ditemukan'
                });
            }
            
            const total = await Booking.calculateTotal(
                booking.id_fasilitas,
                booking.jam_mulai,
                booking.jam_selesai
            );
            
            return res.json({
                success: true,
                data: {
                    ...booking,
                    durasi: total.durasi,
                    total_harga: total.total_harga
                }
            });
        } catch (error) {
            console.error('Error getting booking by id:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    },

    // PUT /api/bookings/:id/confirm-payment - Konfirmasi pembayaran
    confirmPayment: async (req, res) => {
        try {
            const { id } = req.params;
            const userId = req.user.id;
            const { bukti_pembayaran } = req.body;
            
            const booking = await Booking.getById(id, userId);
            
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Booking tidak ditemukan'
                });
            }
            
            if (booking.status_booking === 'ditolak') {
                return res.status(400).json({
                    success: false,
                    message: 'Booking telah ditolak, tidak dapat melanjutkan pembayaran'
                });
            }
            
            if (booking.status_pembayaran !== 'belum_bayar') {
                return res.status(400).json({
                    success: false,
                    message: 'Pembayaran sudah diproses sebelumnya'
                });
            }
            
            const updated = await Booking.updatePaymentStatus(
                id, 
                'menunggu_verifikasi',
                bukti_pembayaran
            );
            
            if (!updated) {
                return res.status(400).json({
                    success: false,
                    message: 'Gagal mengkonfirmasi pembayaran'
                });
            }
            
            return res.json({
                success: true,
                message: 'Konfirmasi pembayaran berhasil dikirim. Menunggu verifikasi admin.'
            });
        } catch (error) {
            console.error('Error confirming payment:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    },

    // DELETE /api/bookings/:id - Batalkan booking
    cancelBooking: async (req, res) => {
        try {
            const { id } = req.params;
            const userId = req.user.id;
            
            const booking = await Booking.getById(id, userId);
            
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Booking tidak ditemukan'
                });
            }
            
            if (booking.status_booking !== 'pending') {
                return res.status(400).json({
                    success: false,
                    message: 'Hanya bisa membatalkan booking dengan status pending'
                });
            }
            
            const [result] = await require('../config/db').pool.query(
                'UPDATE bookings SET status_booking = "ditolak" WHERE id = ? AND id_user = ?',
                [id, userId]
            );
            
            if (result.affectedRows === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Gagal membatalkan booking'
                });
            }
            
            return res.json({
                success: true,
                message: 'Booking berhasil dibatalkan'
            });
        } catch (error) {
            console.error('Error canceling booking:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    },

    // POST /api/bookings/:id/upload-bukti - Upload bukti pembayaran
    uploadBuktiPembayaran: async (req, res) => {
        try {
            const { id } = req.params;
            const userId = req.user.id;

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: 'File bukti pembayaran tidak ditemukan'
                });
            }

            const booking = await Booking.getById(id, userId);
            if (!booking) {
                const fs = require('fs');
                fs.unlink(req.file.path, (err) => {});
                return res.status(404).json({
                    success: false,
                    message: 'Booking tidak ditemukan'
                });
            }

            if (booking.status_pembayaran === 'lunas') {
                const fs = require('fs');
                fs.unlink(req.file.path, (err) => {});
                return res.status(400).json({
                    success: false,
                    message: 'Pembayaran sudah lunas, tidak dapat mengupload ulang'
                });
            }

            const filePath = req.file.path.replace(/\\/g, '/');
            const updated = await Booking.updateBuktiPembayaran(id, filePath);

            if (!updated) {
                const fs = require('fs');
                fs.unlink(req.file.path, (err) => {});
                return res.status(400).json({
                    success: false,
                    message: 'Gagal menyimpan bukti pembayaran'
                });
            }

            return res.json({
                success: true,
                message: 'Bukti pembayaran berhasil diupload',
                data: { file: filePath }
            });

        } catch (error) {
            console.error('Error uploading bukti:', error);
            if (req.file) {
                const fs = require('fs');
                fs.unlink(req.file.path, (err) => {});
            }
            return res.status(500).json({
                success: false,
                message: error.message || 'Terjadi kesalahan server'
            });
        }
    },

    // ==================== FUNGSI PETUGAS ====================
    
    // ✅ APPROVE booking oleh petugas + NOTIFIKASI
    approveBookingByPetugas: async (req, res) => {
        try {
            const { id } = req.params;
            
            // Cek booking (tanpa user id)
            const booking = await Booking.getById(id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Booking tidak ditemukan'
                });
            }
            
            // Update status booking menjadi 'disetujui'
            const db = require('../config/db');
            const [result] = await db.pool.query(
                'UPDATE bookings SET status_booking = "disetujui" WHERE id = ?',
                [id]
            );
            
            if (result.affectedRows === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Gagal menyetujui booking'
                });
            }
            
            // 🔔 BUAT NOTIFIKASI UNTUK USER
            await Notification.create(
                booking.id_user,
                booking.id,
                `✅ Booking ${booking.kode_booking} telah DISETUJUI oleh petugas.`,
                'approved'
            );
            
            return res.json({
                success: true,
                message: 'Booking berhasil disetujui',
                data: { id }
            });
        } catch (error) {
            console.error('Error approving booking:', error);
            return res.status(500).json({
                success: false,
                message: error.message || 'Terjadi kesalahan server'
            });
        }
    },

    // ❌ REJECT booking oleh petugas + NOTIFIKASI (sudah ada, tapi kita tambah notifikasi)
    rejectBookingByPetugas: async (req, res) => {
        try {
            const { id } = req.params;
            const { alasan_penolakan } = req.body;

            if (!alasan_penolakan) {
                return res.status(400).json({
                    success: false,
                    message: 'Alasan penolakan harus diisi'
                });
            }

            const booking = await Booking.getById(id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Booking tidak ditemukan'
                });
            }

            // Update status dan alasan
            const updated = await Booking.rejectById(id, alasan_penolakan);
            if (!updated) {
                return res.status(400).json({
                    success: false,
                    message: 'Gagal menolak booking'
                });
            }

            // 🔔 BUAT NOTIFIKASI UNTUK USER
            await Notification.create(
                booking.id_user,
                booking.id,
                `❌ Booking ${booking.kode_booking} DITOLAK. Alasan: ${alasan_penolakan}`,
                'rejected'
            );

            return res.json({
                success: true,
                message: 'Booking berhasil ditolak',
                data: { id, alasan_penolakan }
            });
        } catch (error) {
            console.error('Error rejecting booking:', error);
            return res.status(500).json({
                success: false,
                message: error.message || 'Terjadi kesalahan server'
            });
        }
    },
};

module.exports = bookingController;