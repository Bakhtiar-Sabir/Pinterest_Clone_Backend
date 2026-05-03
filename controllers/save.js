const Pin = require('../models/Pin');

// Add save/unsave directly on pin
exports.savePin = async (req, res) => {
  try {
    const pin = await Pin.findById(req.params.id);
    if (!pin) return res.status(404).json({ message: 'Pin not found' });
    pin.saves.addToSet(req.user._id);
    await pin.save();
    res.json({ message: 'Pin saved', saves: pin.saves.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.unsavePin = async (req, res) => {
  try {
    const pin = await Pin.findById(req.params.id);
    if (!pin) return res.status(404).json({ message: 'Pin not found' });
    pin.saves.pull(req.user._id);
    await pin.save();
    res.json({ message: 'Pin unsaved', saves: pin.saves.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
