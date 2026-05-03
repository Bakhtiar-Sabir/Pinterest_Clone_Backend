const express = require('express');
const router  = express.Router();
const { getUserProfile, updateUser, updatePassword, followUser, unfollowUser } = require('../controllers/users');
const { protect } = require('../middleware/auth');

router.get('/:username', getUserProfile);
router.put('/:id', protect, updateUser);
router.put('/:id/password', protect, updatePassword);
router.post('/:id/follow', protect, followUser);
router.delete('/:id/follow', protect, unfollowUser);

module.exports = router;
