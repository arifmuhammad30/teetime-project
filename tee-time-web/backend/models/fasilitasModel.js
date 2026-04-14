// Model untuk tabel fasilitas
const { pool } = require('../config/db');

const Fasilitas = {
    // Ambil semua fasilitas
    getAll: async () => {
        try {
            const [rows] = await pool.query(
                'SELECT * FROM fasilitas ORDER BY nama_lapangan ASC'
            );
            return rows;
        } catch (error) {
            throw error;
        }
    },

    // Ambil fasilitas by ID
    getById: async (id) => {
        try {
            const [rows] = await pool.query(
                'SELECT * FROM fasilitas WHERE id = ?', 
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    },

    // Cek ketersediaan lapangan
    checkAvailability: async (id_fasilitas, tanggal, jam_mulai, jam_selesai) => {
        try {
            const [rows] = await pool.query(
                `SELECT * FROM bookings 
                WHERE id_fasilitas = ? 
                AND tanggal = ? 
                AND (
                    (jam_mulai < ? AND jam_selesai > ?) OR
                    (jam_mulai >= ? AND jam_mulai < ?) OR
                    (jam_selesai > ? AND jam_selesai <= ?)
                )
                AND status_booking != 'ditolak'`,
                [id_fasilitas, tanggal, jam_selesai, jam_mulai, jam_mulai, jam_selesai, jam_mulai, jam_selesai]
            );
            return rows.length === 0; // true jika tersedia
        } catch (error) {
            throw error;
        }
    }
};

module.exports = Fasilitas;