const bcrypt = require('bcryptjs');
const UserModel = require('../models/userModel');
const logActivity = require('../utils/logger');

const userController = {
  async getAllUsers(req, res) {
    try {
      const users = await UserModel.findAll(req.user.id);
      res.json({ success: true, data: users });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil data users' });
    }
  },

  async getUserById(req, res) {
    try {
      const { id } = req.params;
      const user = await UserModel.findById(id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
      }
      res.json({ success: true, data: user });
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil data user' });
    }
  },

  async createUser(req, res) {
    try {
      const { name, email, password, role } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Nama, email, dan password harus diisi' });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ success: false, message: 'Format email tidak valid' });
      }

      const emailExists = await UserModel.emailExists(email);
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email sudah terdaftar' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const userId = await UserModel.create({
        name,
        email,
        password: hashedPassword,
        role: role || 'user'
      });

      const newUser = await UserModel.findById(userId);

      // ✅ LOG CREATE USER
      try {
        await logActivity(req, req.user.id, 'admin', 'create_user', `Membuat user baru: ${email} dengan role ${role || 'user'}`);
      } catch (err) {
        console.error('Gagal simpan log create_user:', err.message);
      }

      res.status(201).json({
        success: true,
        message: 'User berhasil dibuat',
        data: newUser
      });

    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({ success: false, message: 'Gagal membuat user' });
    }
  },

  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const { name, email, role } = req.body;

      if (!name || !email || !role) {
        return res.status(400).json({ success: false, message: 'Semua field harus diisi' });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ success: false, message: 'Format email tidak valid' });
      }

      const emailExists = await UserModel.emailExists(email, id);
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email sudah digunakan oleh user lain' });
      }

      const updated = await UserModel.update(id, { name, email, role });
      if (!updated) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
      }

      const updatedUser = await UserModel.findById(id);

      // ✅ LOG UPDATE USER
      try {
        await logActivity(req, req.user.id, 'admin', 'update_user', `Mengupdate user ID ${id} - ${email}`);
      } catch (err) {
        console.error('Gagal simpan log update_user:', err.message);
      }

      res.json({
        success: true,
        message: 'User berhasil diupdate',
        data: updatedUser
      });

    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengupdate user' });
    }
  },

  async deleteUser(req, res) {
    try {
      const { id } = req.params;

      if (parseInt(id) === req.user.id) {
        return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun sendiri' });
      }

      const userToDelete = await UserModel.findById(id);
      if (!userToDelete) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
      }

      const deleted = await UserModel.delete(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
      }

      // ✅ LOG DELETE USER
      try {
        await logActivity(req, req.user.id, 'admin', 'delete_user', `Menghapus user ID ${id} - ${userToDelete.email}`);
      } catch (err) {
        console.error('Gagal simpan log delete_user:', err.message);
      }

      res.json({ success: true, message: 'User berhasil dihapus' });

    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ success: false, message: 'Gagal menghapus user' });
    }
  }
};

module.exports = userController;