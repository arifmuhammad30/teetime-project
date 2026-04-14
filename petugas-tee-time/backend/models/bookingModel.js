const db = require('../config/db');

const Booking = {
    // Ambil semua booking yang perlu diverifikasi
    getPendingBookings: async () => {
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
        return rows;
    },

    // Ambil booking berdasarkan ID
    getById: async (id) => {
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
            WHERE b.id = ?
        `, [id]);
        return rows[0];
    },

    // Dashboard statistics
    getDashboardStats: async () => {
        const [rows] = await db.query(`
            SELECT 
                COUNT(CASE WHEN status_booking = 'pending' THEN 1 END) as pending_count,
                COUNT(CASE WHEN status_booking = 'disetujui' AND DATE(created_at) = CURDATE() THEN 1 END) as approved_count,
                COUNT(CASE WHEN status_booking = 'ditolak' AND DATE(created_at) = CURDATE() THEN 1 END) as rejected_count,
                COUNT(CASE WHEN status_pembayaran = 'menunggu_verifikasi' THEN 1 END) as payment_pending_count
            FROM bookings
        `);
        return rows[0];
    },

    // Approve booking
    approve: async (id) => {
        const [result] = await db.query(
            `UPDATE bookings 
             SET status_booking = 'disetujui', 
                 status_pembayaran = 'lunas'
             WHERE id = ?`,
            [id]
        );
        return result;
    },

// Reject booking dengan alasan
reject: async (id, alasan_penolakan = null) => {
    const [result] = await db.query(
        `UPDATE bookings 
         SET status_booking = 'ditolak', 
             status_pembayaran = 'ditolak',
             alasan_penolakan = ?
         WHERE id = ?`,
        [alasan_penolakan, id]
    );
    return result;
},

    // models/bookingModel.js
updateBuktiPembayaran: async (id, buktiPath) => {
    const [result] = await db.query(
        'UPDATE bookings SET bukti_pembayaran = ? WHERE id = ?',
        [buktiPath, id]
    );
    return result.affectedRows > 0;
}
};

module.exports = Booking;