const db = require('../config/db');

const UserModel = {
  // Login admin berdasarkan email
  async findByEmail(email) {
    try {
      const [rows] = await db.execute(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  },

  // Ambil semua users (kecuali admin yang sedang login)
  async findAll(excludeId = null) {
    try {
      let query = 'SELECT id, name, email, role, created_at, updated_at FROM users';
      const params = [];
      
      if (excludeId) {
        query += ' WHERE id != ?';
        params.push(excludeId);
      }
      
      query += ' ORDER BY created_at DESC';
      const [rows] = await db.execute(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  },

  // Ambil user berdasarkan ID
  async findById(id) {
    try {
      const [rows] = await db.execute(
        'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?',
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  },

  // Buat user baru
  async create(userData) {
    try {
      const { name, email, password, role } = userData;
      const [result] = await db.execute(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, password, role || 'user']
      );
      return result.insertId;
    } catch (error) {
      throw error;
    }
  },

  // Update user
  async update(id, userData) {
    try {
      const { name, email, role } = userData;
      const [result] = await db.execute(
        'UPDATE users SET name = ?, email = ?, role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [name, email, role, id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  },

  // Hapus user
  async delete(id) {
    try {
      const [result] = await db.execute(
        'DELETE FROM users WHERE id = ?',
        [id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  },

  // Cek apakah email sudah terdaftar (untuk validasi)
  async emailExists(email, excludeId = null) {
    try {
      let query = 'SELECT COUNT(*) as count FROM users WHERE email = ?';
      const params = [email];
      
      if (excludeId) {
        query += ' AND id != ?';
        params.push(excludeId);
      }
      
      const [rows] = await db.execute(query, params);
      return rows[0].count > 0;
    } catch (error) {
      throw error;
    }
  }
};

module.exports = UserModel;