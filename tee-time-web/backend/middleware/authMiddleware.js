// Middleware untuk validasi JWT token
// nanti digunakan untuk melindungi route yang butuh login

const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = {
    // Middleware untuk verifikasi token
    verifyToken: (req, res, next) => {
        try {
            // Ambil token dari header
            const authHeader = req.headers.authorization;
            
            if (!authHeader) {
                return res.status(401).json({
                    success: false,
                    message: 'Access denied. No token provided.'
                });
            }

            // Format: Bearer <token>
            const token = authHeader.split(' ')[1];
            
            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: 'Access denied. Invalid token format.'
                });
            }

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'teetime_secret_key');
            
            // Simpan data user di request
            req.user = decoded;
            
            next();
        } catch (error) {
            if (error.name === 'JsonWebTokenError') {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid token.'
                });
            }
            
            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({
                    success: false,
                    message: 'Token expired. Please login again.'
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error.'
            });
        }
    }
};

module.exports = authMiddleware;