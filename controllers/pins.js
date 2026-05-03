const Pin = require('../models/Pin');
const Board = require('../models/Board');
const cloudinary = require('../utils/cloudinary');
const streamifier = require('streamifier');

exports.createPin = async (req, res) => {
  try {
    const { title, description, destinationUrl, tags, category } = req.body;
    let imageUrl = '';

    if (req.file) {
      // Upload from file
      const streamUpload = (req) => {
        return new Promise((resolve, reject) => {
          let stream = cloudinary.uploader.upload_stream(
            { folder: 'pinterest_clone_pins' },
            (error, result) => {
              if (result) {
                resolve(result);
              } else {
                reject(error);
              }
            }
          );
          streamifier.createReadStream(req.file.buffer).pipe(stream);
        });
      };
      
      const result = await streamUpload(req);
      imageUrl = result.secure_url;
    } else if (req.body.imageUrl) {
      // Upload from URL or paste
      const result = await cloudinary.uploader.upload(req.body.imageUrl, {
        folder: 'pinterest_clone_pins'
      });
      imageUrl = result.secure_url;
    } else {
      return res.status(400).json({ message: 'Image is required' });
    }

    const pin = await Pin.create({
      title,
      description,
      imageUrl,
      destinationUrl,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      category,
      creator: req.user._id
    });

    const boardId = req.body.boardId;
    if (boardId) {
      const board = await Board.findById(boardId);
      if (board && board.owner.toString() === req.user._id.toString()) {
        board.pins.addToSet(pin._id);
        await board.save();
      }
    }

    res.status(201).json(pin);
  } catch (error) {
    res.status(500).json({ message: 'Error creating pin', error: error.message });
  }
};

exports.getPins = async (req, res) => {
  try {
    const page     = parseInt(req.query.page)  || 1;
    const limit    = parseInt(req.query.limit)  || 20;
    const category = req.query.category || '';
    const skip     = (page - 1) * limit;

    const filter = category ? { category } : {};

    const pins = await Pin.find(filter)
      .populate('creator', 'name username avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json(pins);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pins', error: error.message });
  }
};

exports.getPinById = async (req, res) => {
  try {
    const pin = await Pin.findById(req.params.id)
      .populate('creator', 'name username avatar followers')
      .populate('saves', 'name username');

    if (!pin) {
      return res.status(404).json({ message: 'Pin not found' });
    }

    res.status(200).json(pin);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pin', error: error.message });
  }
};
