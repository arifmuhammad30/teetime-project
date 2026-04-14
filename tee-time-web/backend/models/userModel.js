// Model untuk tabel users
// nanti digunakan oleh authController dan bookingController

const { pool } = require('../config/db');

const User = {
    // Cari user berdasarkan email
    findByEmail: async (email) => {
        try {
            const [rows] = await pool.query(
                'SELECT * FROM users WHERE email = ?', 
                [email]
            );
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    },

    // Cari user berdasarkan ID
    findById: async (id) => {
        try {
            const [rows] = await pool.query(
                'SELECT id, name, email, role, created_at FROM users WHERE id = ?', 
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    },

    // Buat user baru
    create: async (userData) => {
        try {
            const { name, email, password, role = 'user' } = userData;
            
            const [result] = await pool.query(
                'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
                [name, email, password, role]
            );
            
            return { id: result.insertId, name, email, role };
        } catch (error) {
            // Jika error duplicate email
            if (error.code === 'ER_DUP_ENTRY') {
                throw new Error('Email sudah terdaftar');
            }
            throw error;
        }
    }
};

module.exports = User;