const db = require('../config/db');

const Notification = {
    getByUser: async (userId) => {
        try {
            const [rows] = await db.pool.execute(
                'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
                [userId]
            );
            return rows;
        } catch (error) {
            console.error('Error getByUser:', error);
            return [];
        }
    },

    countUnread: async (userId) => {
        try {
            const [rows] = await db.pool.execute(
                'SELECT COUNT(*) as total FROM notifications WHERE user_id = ? AND is_read = 0',
                [userId]
            );
            return rows;
        } catch (error) {
            console.error('Error countUnread:', error);
            return [{ total: 0 }];
        }
    },

    markAsRead: async (id, userId) => {
        try {
            const [result] = await db.pool.execute(
                'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
                [id, userId]
            );
            return result;
        } catch (error) {
            console.error('Error markAsRead:', error);
            return null;
        }
    },

    markAllRead: async (userId) => {
        try {
            const [result] = await db.pool.execute(
                'UPDATE notifications SET is_read = 1 WHERE user_id = ?',
                [userId]
            );
            return result;
        } catch (error) {
            console.error('Error markAllRead:', error);
            return null;
        }
    }
};

module.exports = Notification;