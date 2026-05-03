const express = require('express');
const router  = express.Router({ mergeParams: true });
const { getComments, addComment, deleteComment } = require('../controllers/comments');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(getComments)
  .post(protect, addComment);

router.delete('/:commentId', protect, deleteComment);

module.exports = router;
