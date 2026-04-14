const db = require('../config/db');

const logActivity = async (req, userId, role, action, details = null) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || null;
        const detailText = details ? (typeof details === 'object' ? JSON.stringify(details) : details) : null;
        
        await db.pool.query(
            `INSERT INTO activity_logs (user_id, role, action, details, ip_address, user_agent) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, role, action, detailText, ip, req.headers['user-agent']]
        );
    } catch (err) {
        console.error('Log error:', err.message);
    }
};

module.exports = logActivity;