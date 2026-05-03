const express = require('express');
const router  = express.Router();
const { createPin, getPins, getPinById } = require('../controllers/pins');
const { savePin, unsavePin }             = require('../controllers/save');
const { protect }                        = require('../middleware/auth');
const upload                             = require('../middleware/upload');
const commentRouter                      = require('./comments');

// Nested comments
router.use('/:pinId/comments', commentRouter);

// Pin CRUD (public read; create requires auth)
router.get('/', getPins);
router.post('/', protect, upload.single('image'), createPin);
router.get('/:id', getPinById);

// Save / unsave
router.post('/:id/save',    protect, savePin);
router.delete('/:id/save',  protect, unsavePin);

module.exports = router;
