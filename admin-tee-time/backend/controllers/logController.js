const LogModel = require('../models/logModel');

const getLogs = (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const filters = {
        role: req.query.role || 'all',
        action: req.query.action || '',
        start_date: req.query.start_date || '',
        end_date: req.query.end_date || ''
    };

    LogModel.getAll(filters, limit, offset, (err, logs) => {
        if (err) {
            console.error('Get all logs error:', err);
            return res.status(500).json({ message: 'Gagal mengambil log', error: err.message });
        }
        LogModel.getCount(filters, (errCount, totalResult) => {
            if (errCount) {
                console.error('Get count error:', errCount);
                return res.status(500).json({ message: 'Gagal menghitung log' });
            }
            res.json({
                logs: logs || [],
                total: totalResult[0]?.total || 0,
                page,
                totalPages: Math.ceil((totalResult[0]?.total || 0) / limit)
            });
        });
    });
};

module.exports = { getLogs };