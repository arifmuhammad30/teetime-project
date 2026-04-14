const db = require('../config/db');

const LogModel = {
    create: (data, callback) => {
        const sql = `INSERT INTO activity_logs 
                     (user_id, role, action, details, ip_address, user_agent) 
                     VALUES (?, ?, ?, ?, ?, ?)`;
        db.pool.query(sql, [
            data.user_id || null,
            data.role,
            data.action,
            data.details,
            data.ip_address,
            data.user_agent
        ], (err, result) => {
            if (err) console.error('❌ LogModel.create error:', err);
            if (callback) callback(err, result);
        });
    },

    getAll: (filters, limit, offset, callback) => {
        let sql = `SELECT l.*, u.name as user_name 
                   FROM activity_logs l 
                   LEFT JOIN users u ON l.user_id = u.id 
                   WHERE 1=1`;
        const params = [];

        if (filters.role && filters.role !== 'all') {
            sql += ` AND l.role = ?`;
            params.push(filters.role);
        }
        if (filters.action) {
            sql += ` AND l.action LIKE ?`;
            params.push(`%${filters.action}%`);
        }
        if (filters.start_date) {
            sql += ` AND DATE(l.created_at) >= ?`;
            params.push(filters.start_date);
        }
        if (filters.end_date) {
            sql += ` AND DATE(l.created_at) <= ?`;
            params.push(filters.end_date);
        }

        sql += ` ORDER BY l.created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        db.pool.query(sql, params, callback);
    },

    getCount: (filters, callback) => {
        let sql = `SELECT COUNT(*) as total FROM activity_logs l WHERE 1=1`;
        const params = [];
        if (filters.role && filters.role !== 'all') {
            sql += ` AND l.role = ?`;
            params.push(filters.role);
        }
        if (filters.action) {
            sql += ` AND l.action LIKE ?`;
            params.push(`%${filters.action}%`);
        }
        if (filters.start_date) {
            sql += ` AND DATE(l.created_at) >= ?`;
            params.push(filters.start_date);
        }
        if (filters.end_date) {
            sql += ` AND DATE(l.created_at) <= ?`;
            params.push(filters.end_date);
        }
        db.pool.query(sql, params, callback);
    }
};

module.exports = LogModel;