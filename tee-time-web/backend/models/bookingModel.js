// Model untuk tabel bookings
const { pool } = require('../config/db');

const Booking = {
    // Buat booking baru
    create: async (bookingData) => {
        try {
            const { id_user, id_fasilitas, tanggal, jam_mulai, jam_selesai, kode_booking } = bookingData;
            
            const [result] = await pool.query(
                `INSERT INTO bookings 
                (id_user, id_fasilitas, tanggal, jam_mulai, jam_selesai, kode_booking) 
                VALUES (?, ?, ?, ?, ?, ?)`,
                [id_user, id_fasilitas, tanggal, jam_mulai, jam_selesai, kode_booking]
            );
            
            return { id: result.insertId, ...bookingData };
        } catch (error) {
            throw error;
        }
    },

    getByUserId: async (userId) => {
        try {
            const [rows] = await pool.query(
                `SELECT b.*, f.nama_lapangan, f.jenis, f.harga_per_jam 
                FROM bookings b 
                JOIN fasilitas f ON b.id_fasilitas = f.id 
                WHERE b.id_user = ? 
                ORDER BY b.tanggal DESC, b.jam_mulai DESC`,
                [userId]
            );
            return rows;
        } catch (error) {
            throw error;
        }
    },

    // Ambil booking by ID
    getById: async (id, userId = null) => {
        try {
            let query = `SELECT b.*, f.nama_lapangan, f.jenis, f.harga_per_jam 
                        FROM bookings b 
                        JOIN fasilitas f ON b.id_fasilitas = f.id 
                        WHERE b.id = ?`;
            const params = [id];
            
            if (userId) {
                query += ' AND b.id_user = ?';
                params.push(userId);
            }
            
            const [rows] = await pool.query(query, params);
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    },

    // Ambil booking by kode booking
    getByKodeBooking: async (kode, userId = null) => {
        try {
            console.log(`🔍 Query booking kode: ${kode}, user: ${userId}`);
            
            let query = `
                SELECT 
                    b.*, 
                    f.nama_lapangan, 
                    f.jenis, 
                    f.harga_per_jam,
                    f.harga_per_jam as price_per_hour
                FROM bookings b 
                INNER JOIN fasilitas f ON b.id_fasilitas = f.id 
                WHERE b.kode_booking = ?
            `;
            
            const params = [kode];
            
            if (userId) {
                query += ' AND b.id_user = ?';
                params.push(userId);
            }
            
            console.log('📝 Query:', query);
            console.log('🔢 Params:', params);
            
            const [rows] = await pool.query(query, params);
            
            if (rows.length > 0) {
                const booking = rows[0];
                console.log('✅ Booking found:', {
                    kode: booking.kode_booking,
                    fasilitas_id: booking.id_fasilitas,
                    nama_lapangan: booking.nama_lapangan,
                    harga_per_jam: booking.harga_per_jam,
                    price_per_hour: booking.price_per_hour
                });
                return booking;
            }
            
            console.log('❌ No booking found');
            return null;
            
        } catch (error) {
            console.error('❌ Error in getByKodeBooking:', error);
            throw error;
        }
    },

    // Update status pembayaran
    updatePaymentStatus: async (id, status, bukti_pembayaran = null) => {
        try {
            const [result] = await pool.query(
                `UPDATE bookings 
                SET status_pembayaran = ?, 
                    bukti_pembayaran = COALESCE(?, bukti_pembayaran)
                WHERE id = ?`,
                [status, bukti_pembayaran, id]
            );
            
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    },

    // Hitung total jam dan harga - FIXED VERSION
    calculateTotal: async (id_fasilitas, jam_mulai, jam_selesai) => {
        try {
            console.log('💰 calculateTotal called with:', {
                id_fasilitas,
                jam_mulai,
                jam_selesai
            });
            
            // Normalisasi format waktu
            const normalizeTime = (timeStr) => {
                if (!timeStr) return '00:00:00';
                
                // Jika sudah ada detik, biarkan
                if (timeStr.includes(':') && timeStr.split(':').length === 3) {
                    return timeStr;
                }
                
                // Jika format HH:MM, tambah detik
                if (timeStr.includes(':') && timeStr.split(':').length === 2) {
                    return timeStr + ':00';
                }
                
                // Jika format HHMM, ubah ke HH:MM:SS
                if (timeStr.length === 4) {
                    return timeStr.substring(0, 2) + ':' + timeStr.substring(2) + ':00';
                }
                
                return '00:00:00';
            };
            
            const jamMulaiNormalized = normalizeTime(jam_mulai.toString());
            const jamSelesaiNormalized = normalizeTime(jam_selesai.toString());
            
            console.log('🔄 Normalized times:', {
                original: { jam_mulai, jam_selesai },
                normalized: { jamMulaiNormalized, jamSelesaiNormalized }
            });
            
            // Ambil harga per jam dari fasilitas
            const [fasilitas] = await pool.query(
                'SELECT harga_per_jam FROM fasilitas WHERE id = ?',
                [id_fasilitas]
            );
            
            console.log('💰 Fasilitas query result:', fasilitas);
            
            if (fasilitas.length === 0) {
                throw new Error('Fasilitas tidak ditemukan');
            }
            
            const hargaPerJam = parseFloat(fasilitas[0].harga_per_jam);
            console.log('💰 harga_per_jam:', hargaPerJam);
            
            // Parse waktu dengan aman
            const parseTime = (timeStr) => {
                const parts = timeStr.split(':');
                const hours = parseInt(parts[0]) || 0;
                const minutes = parseInt(parts[1]) || 0;
                const seconds = parseInt(parts[2]) || 0;
                
                // Buat tanggal referensi (1970-01-01)
                const date = new Date(1970, 0, 1, hours, minutes, seconds);
                return date;
            };
            
            const start = parseTime(jamMulaiNormalized);
            const end = parseTime(jamSelesaiNormalized);
            
            console.log('⏰ Time calculation:', {
                start: start.toString(),
                end: end.toString(),
                startISO: start.toISOString(),
                endISO: end.toISOString()
            });
            
            const diffMs = end - start;
            const diffHours = diffMs / (1000 * 60 * 60);
            
            if (diffHours <= 0) {
                throw new Error('Jam selesai harus lebih besar dari jam mulai');
            }
            
            const total_harga = hargaPerJam * diffHours;
            
            console.log('💰 Final calculation:', {
                hargaPerJam: hargaPerJam,
                diffHours: diffHours,
                total_harga: total_harga
            });
            
            return {
                durasi: diffHours,
                total_harga: total_harga
            };
        } catch (error) {
            console.error('❌ Error in calculateTotal:', error);
            throw error;
        }
    },

    // Cek kode booking terakhir untuk generate
    getLastKodeBooking: async () => {
        try {
            const [rows] = await pool.query(
                'SELECT kode_booking FROM bookings ORDER BY id DESC LIMIT 1'
            );
            return rows[0] ? rows[0].kode_booking : null;
        } catch (error) {
            throw error;
        }
    },

    // Update hanya kolom bukti_pembayaran
updateBuktiPembayaran: async (id, bukti_pembayaran) => {
    try {
        const [result] = await pool.query(
            'UPDATE bookings SET bukti_pembayaran = ? WHERE id = ?',
            [bukti_pembayaran, id]
        );
        return result.affectedRows > 0;
    } catch (error) {
        throw error;
    }
},

// Reject booking by ID dengan alasan (untuk petugas)
rejectById: async (id, alasan_penolakan) => {
    try {
        const [result] = await pool.query(
            `UPDATE bookings 
             SET status_booking = 'ditolak', 
                 alasan_penolakan = ? 
             WHERE id = ?`,
            [alasan_penolakan, id]
        );
        return result.affectedRows > 0;
    } catch (error) {
        throw error;
    }
},
};

module.exports = Booking;