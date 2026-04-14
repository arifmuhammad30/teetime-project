// ❌ HAPUS INI (karena user & petugas tidak punya model LogModel)
// const LogModel = require('../models/logModel');

// ✅ GUNAKAN INI (langsung query ke database)
const db = require('../config/db');

const getIp = (req) => {
    return req.headers['x-forwarded-for'] || req.socket.remoteAddress || null;
};

const logActivity = (req, userId, role, action, details = null) => {
    try {
        const sql = `INSERT INTO activity_logs 
                     (user_id, role, action, details, ip_address, user_agent) 
                     VALUES (?, ?, ?, ?, ?, ?)`;
        
        db.query(sql, [
            userId || null,
            role,
            action,
            details ? (typeof details === 'object' ? JSON.stringify(details) : details) : null,
            getIp(req),
            req.headers['user-agent'] || null
        ], (err) => {
            if (err) console.error('⚠️ Gagal menyimpan log:', err.message);
        });
    } catch (error) {
        console.error('❌ Error di logActivity:', error.message);
    }
};

module.exports = logActivity;