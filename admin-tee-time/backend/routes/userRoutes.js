const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authenticateToken = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/roleMiddleware');

// Semua route di bawah ini membutuhkan autentikasi dan role admin
router.use(authenticateToken, isAdmin);

// CRUD Users
router.get('/', userController.getAllUsers);
router.get('/:id', userController.getUserById);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

module.exports = router;