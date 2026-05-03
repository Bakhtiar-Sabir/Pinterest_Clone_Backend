const Board = require('../models/Board');
const Pin   = require('../models/Pin');
const User  = require('../models/User');

exports.getUserBoards = async (req, res) => {
  try {
    const boards = await Board.find({ owner: req.user._id })
      .populate({ path: 'pins', select: 'imageUrl', options: { limit: 3 } });
    res.json(boards);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getBoardBySlug = async (req, res) => {
  try {
    const { username, boardSlug } = req.params;
    const owner = await User.findOne({ username }).select('_id');
    if (!owner) return res.status(404).json({ message: 'User not found' });

    const board = await Board.findOne({ slug: boardSlug, owner: owner._id })
      .populate('owner', 'name username avatar')
      .populate({ path: 'pins', populate: { path: 'creator', select: 'name username avatar' } });
    if (!board) return res.status(404).json({ message: 'Board not found' });
    res.json(board);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createBoard = async (req, res) => {
  try {
    const { name, description, isSecret } = req.body;
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const board = await Board.create({ name, slug, description, isSecret: isSecret || false, owner: req.user._id });
    res.status(201).json(board);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateBoard = async (req, res) => {
  try {
    const board = await Board.findById(req.params.id);
    if (!board) return res.status(404).json({ message: 'Board not found' });
    if (board.owner.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });
    Object.assign(board, req.body);
    await board.save();
    res.json(board);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteBoard = async (req, res) => {
  try {
    const board = await Board.findById(req.params.id);
    if (!board) return res.status(404).json({ message: 'Board not found' });
    if (board.owner.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });
    await board.deleteOne();
    res.json({ message: 'Board deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.addPinToBoard = async (req, res) => {
  try {
    const board = await Board.findById(req.params.id);
    if (!board) return res.status(404).json({ message: 'Board not found' });
    board.pins.addToSet(req.body.pinId);
    await board.save();
    res.json(board);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.removePinFromBoard = async (req, res) => {
  try {
    const board = await Board.findById(req.params.id);
    if (!board) return res.status(404).json({ message: 'Board not found' });
    board.pins.pull(req.params.pinId);
    await board.save();
    res.json(board);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.savePin = async (req, res) => {
  try {
    const pin = await Pin.findById(req.params.pinId);
    if (!pin) return res.status(404).json({ message: 'Pin not found' });
    pin.saves.addToSet(req.user._id);
    await pin.save();
    res.json({ message: 'Pin saved', saves: pin.saves.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.unsavePin = async (req, res) => {
  try {
    const pin = await Pin.findById(req.params.pinId);
    if (!pin) return res.status(404).json({ message: 'Pin not found' });
    pin.saves.pull(req.user._id);
    await pin.save();
    res.json({ message: 'Pin unsaved', saves: pin.saves.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
