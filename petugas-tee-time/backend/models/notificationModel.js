const db = require('../config/db');

const Notification = {
    create: async (userId, bookingId, message, type) => {
        try {
            const query = 'INSERT INTO notifications (user_id, booking_id, message, type) VALUES (?, ?, ?, ?)';
            const [result] = await db.execute(query, [userId, bookingId, message, type]);
            console.log('✅ Notifikasi berhasil dibuat untuk user:', userId);
            return result;
        } catch (error) {
            console.error('❌ Gagal buat notifikasi:', error.message);
            throw error;
        }
    }
};

module.exports = Notification;