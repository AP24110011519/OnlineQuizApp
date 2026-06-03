const express = require('express');
const router = express.Router();
const { register, login, getMe, updateProfile, changePassword, getStudents } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../middleware/validate');

router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.get('/students', protect, authorize('admin'), getStudents);

module.exports = router;
