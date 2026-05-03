const express = require('express');
const router = express.Router();
const { signup, login, logout, refresh, getMe, getSession } = require('../controllers/auth');
const { protect } = require('../middleware/auth');

router.post('/signup', signup);
router.post('/login', login);
router.post('/logout', logout);
router.post('/refresh', refresh);
router.get('/session', getSession);
router.get('/me', protect, getMe);

module.exports = router;
