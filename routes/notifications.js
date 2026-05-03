const express = require('express');
const router  = express.Router();
const { getNotifications, markAllRead } = require('../controllers/notifications');
const { protect } = require('../middleware/auth');

router.get('/',        protect, getNotifications);
router.put('/read',    protect, markAllRead);

module.exports = router;
