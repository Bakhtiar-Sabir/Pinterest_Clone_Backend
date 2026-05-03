const express = require('express');
const router  = express.Router();
const { getUserBoards, getBoardBySlug, createBoard, updateBoard, deleteBoard, addPinToBoard, removePinFromBoard, savePin, unsavePin } = require('../controllers/boards');
const { protect } = require('../middleware/auth');

// Board CRUD
router.get('/my',                  protect, getUserBoards);
router.get('/:username/:boardSlug',        getBoardBySlug);
router.post('/',                   protect, createBoard);
router.put('/:id',                 protect, updateBoard);
router.delete('/:id',              protect, deleteBoard);

// Pins within board
router.post('/:id/pins',           protect, addPinToBoard);
router.delete('/:id/pins/:pinId',  protect, removePinFromBoard);

// Save/unsave a pin
router.post('/save/:pinId',        protect, savePin);
router.delete('/save/:pinId',      protect, unsavePin);

module.exports = router;
