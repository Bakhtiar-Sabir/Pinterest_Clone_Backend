const Pin   = require('../models/Pin');
const User  = require('../models/User');
const Board = require('../models/Board');

exports.search = async (req, res) => {
  try {
    const { q, type, category, limit = 20 } = req.query;

    if (type === 'users') {
      const users = await User.find({
        $or: [
          { name:     { $regex: q, $options: 'i' } },
          { username: { $regex: q, $options: 'i' } },
        ]
      }).select('-password').limit(Number(limit));
      return res.json(users);
    }

    if (type === 'boards') {
      const boards = await Board.find({ name: { $regex: q, $options: 'i' }, isSecret: false })
        .populate('owner', 'name username')
        .populate({ path: 'pins', select: 'imageUrl', options: { limit: 3 } })
        .limit(Number(limit));
      return res.json(boards);
    }

    // Pins (default)
    const query = {};
    if (q) query.$text = { $search: q };
    if (category) query.category = category;

    const pins = await Pin.find(query)
      .populate('creator', 'name username avatar')
      .sort(q ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
      .limit(Number(limit));
    res.json(pins);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
