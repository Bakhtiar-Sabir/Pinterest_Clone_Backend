const User = require('../models/User');
const Pin  = require('../models/Pin');
const Board = require('../models/Board');
const bcrypt = require('bcryptjs');

exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const boards     = await Board.find({ owner: user._id, isSecret: false }).populate({ path: 'pins', select: 'imageUrl', options: { limit: 3 } });
    const createdPins = await Pin.find({ creator: user._id }).populate('creator', 'name username avatar');
    const savedPins   = await Pin.find({ saves: user._id }).populate('creator', 'name username avatar');

    res.json({ user, boards, createdPins, savedPins });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { name, bio, website, username } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { name, bio, website, username },
      { new: true, runValidators: true }
    ).select('-password');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.params.id);
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) return res.status(401).json({ message: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.followUser = async (req, res) => {
  try {
    const toFollow = await User.findById(req.params.id);
    if (!toFollow) return res.status(404).json({ message: 'User not found' });
    if (toFollow._id.toString() === req.user._id.toString())
      return res.status(400).json({ message: 'Cannot follow yourself' });

    await User.findByIdAndUpdate(req.params.id,  { $addToSet: { followers: req.user._id } });
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: req.params.id } });
    res.json({ message: 'Followed successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.unfollowUser = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id,  { $pull: { followers: req.user._id } });
    await User.findByIdAndUpdate(req.user._id, { $pull: { following: req.params.id } });
    res.json({ message: 'Unfollowed successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
