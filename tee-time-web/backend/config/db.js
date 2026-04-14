// Koneksi database MySQL
const mysql = require('mysql2');
require('dotenv').config();

// Buat koneksi pool
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'db_golf',
    timezone: 'Asia/Jakarta',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Konversi ke promise
const promisePool = pool.promise();

// Test koneksi
const testConnection = async () => {
    try {
        const connection = await promisePool.getConnection();
        console.log('✅ Database connected successfully');
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        return false;
    }
};

// EKSPOR YANG BENAR (SEPERTI SEMULA AGAR INDEX.JS TIDAK ERROR)
module.exports = {
    pool: promisePool,
    testConnection: testConnection
};