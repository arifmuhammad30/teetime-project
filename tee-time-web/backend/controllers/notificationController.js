const Notification = require('../models/notificationModel');

const notificationController = {
    getNotifications: async (req, res) => {
        try {
            const userId = req.user.id;
            
            const notifications = await Notification.getByUser(userId);
            const unreadResult = await Notification.countUnread(userId);
            const unreadCount = unreadResult[0]?.total || 0;
            
            res.json({
                success: true,
                data: notifications,
                unreadCount: unreadCount
            });
        } catch (error) {
            console.error('Error getNotifications:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Gagal mengambil notifikasi'
            });
        }
    },

    markAsRead: async (req, res) => {
        try {
            const { id } = req.params;
            const userId = req.user.id;
            
            await Notification.markAsRead(id, userId);
            
            res.json({
                success: true,
                message: 'Notifikasi ditandai sudah dibaca'
            });
        } catch (error) {
            console.error('Error markAsRead:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Gagal update notifikasi'
            });
        }
    },

    markAllRead: async (req, res) => {
        try {
            const userId = req.user.id;
            
            await Notification.markAllRead(userId);
            
            res.json({
                success: true,
                message: 'Semua notifikasi ditandai sudah dibaca'
            });
        } catch (error) {
            console.error('Error markAllRead:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Gagal update semua notifikasi'
            });
        }
    }
};

module.exports = notificationController;