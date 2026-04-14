const LogModel = require('../models/logModel');

const getIp = (req) => {
    return req.headers['x-forwarded-for'] || req.socket.remoteAddress || null;
};

const logActivity = (req, userId, role, action, details = null) => {
    // 🔥 GUNAKAN TRY-CATCH AGAR TIDAK MERUSAK RESPONSE
    try {
        const logData = {
            user_id: userId,
            role: role,
            action: action,
            details: details ? (typeof details === 'object' ? JSON.stringify(details) : details) : null,
            ip_address: getIp(req),
            user_agent: req.headers['user-agent'] || null
        };
        
        // Simpan ke database tanpa callback yang memblokir
        LogModel.create(logData, (err) => {
            if (err) console.error('⚠️ Gagal menyimpan log:', err.message);
        });
    } catch (error) {
        // JANGAN BIARKAN ERROR LOG MERUSAK RESPONSE
        console.error('❌ Error di logActivity:', error.message);
    }
};

module.exports = logActivity;