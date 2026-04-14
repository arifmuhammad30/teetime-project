const db = require('../config/db');

const User = {
    findByEmail: async (email) => {
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        return rows[0];
    },

    findById: async (id) => {
        const [rows] = await db.query('SELECT id, name, email, role FROM users WHERE id = ?', [id]);
        return rows[0];
    },

    verifyPetugas: async (email) => {
        const [rows] = await db.query(
            'SELECT id, name, email, role FROM users WHERE email = ? AND role = "petugas"',
            [email]
        );
        return rows[0];
    }
};

module.exports = User;