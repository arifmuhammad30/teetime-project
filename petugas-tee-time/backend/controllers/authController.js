const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const logActivity = require('../utils/logger');

const authController = {
    login: async (req, res) => {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Email dan password harus diisi'
                });
            }

            const user = await User.findByEmail(email);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Email tidak ditemukan'
                });
            }

            if (user.role !== 'petugas') {
                return res.status(403).json({
                    success: false,
                    message: 'Akses ditolak. Hanya untuk petugas.'
                });
            }

            const validPassword = await bcrypt.compare(password, user.password);
            if (!validPassword) {
                return res.status(400).json({
                    success: false,
                    message: 'Password salah'
                });
            }

            const token = jwt.sign(
                {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                    name: user.name
                },
                process.env.JWT_SECRET,
                { expiresIn: '8h' }
            );

            // ✅ LOG LOGIN (AMAN)
            try {
                logActivity(req, user.id, 'petugas', 'login', `Login berhasil`);
            } catch (err) {
                console.error('Gagal menyimpan log login:', err.message);
            }

            res.json({
                success: true,
                message: 'Login berhasil',
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            });

        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    },
    
    getProfile: async (req, res) => {
        try {
            const user = await User.findById(req.user.id);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User tidak ditemukan'
                });
            }

            res.json({
                success: true,
                data: user
            });
        } catch (error) {
            console.error('Get profile error:', error);
            res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    }
};

module.exports = authController;