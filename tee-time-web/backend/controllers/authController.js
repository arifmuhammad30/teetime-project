const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const logActivity = require('../utils/logger');

require('dotenv').config();

const authController = {
    // REGISTER - POST /api/register
    register: async (req, res) => {
        try {
            const { name, email, password, role = 'user' } = req.body;

            if (!name || !email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Semua field harus diisi.'
                });
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({
                    success: false,
                    message: 'Format email tidak valid.'
                });
            }

            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Password minimal 6 karakter.'
                });
            }

            const existingUser = await User.findByEmail(email);
            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: 'Email sudah terdaftar.'
                });
            }

            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            const newUser = await User.create({
                name,
                email,
                password: hashedPassword,
                role
            });

            const token = jwt.sign(
                { 
                    id: newUser.id, 
                    email: newUser.email, 
                    role: newUser.role 
                },
                process.env.JWT_SECRET || 'teetime_secret_key',
                { expiresIn: '24h' }
            );

            // ✅ LOG REGISTER (AMAN)
            try {
                logActivity(req, newUser.id, 'user', 'register', `User ${email} mendaftar`);
            } catch (err) {
                console.error('Gagal menyimpan log register:', err.message);
            }

            return res.status(201).json({
                success: true,
                message: 'Registrasi berhasil!',
                token,
                user: {
                    id: newUser.id,
                    name: newUser.name,
                    email: newUser.email,
                    role: newUser.role
                }
            });

        } catch (error) {
            console.error('Register error:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server. Silakan coba lagi.'
            });
        }
    },

    // LOGIN - POST /api/login
    login: async (req, res) => {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Email dan password harus diisi.'
                });
            }

            const user = await User.findByEmail(email);
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Email atau password salah.'
                });
            }

            const isPasswordValid = await bcrypt.compare(password, user.password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message: 'Email atau password salah.'
                });
            }

            const token = jwt.sign(
                { 
                    id: user.id, 
                    email: user.email, 
                    role: user.role 
                },
                process.env.JWT_SECRET || 'teetime_secret_key',
                { expiresIn: '24h' }
            );

            // ✅ LOG LOGIN (AMAN)
            try {
                logActivity(req, user.id, 'user', 'login', `Login berhasil`);
            } catch (err) {
                console.error('Gagal menyimpan log login:', err.message);
            }

            return res.json({
                success: true,
                message: 'Login berhasil!',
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
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server. Silakan coba lagi.'
            });
        }
    },

    // GET USER PROFILE - GET /api/profile
    getProfile: async (req, res) => {
        try {
            const userId = req.user.id;
            const user = await User.findById(userId);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User tidak ditemukan.'
                });
            }

            return res.json({
                success: true,
                user
            });

        } catch (error) {
            console.error('Get profile error:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server. Silakan coba lagi.'
            });
        }
    },
};

module.exports = authController;