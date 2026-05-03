const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateTokens = (userId) => {
  const accessSecret = process.env.JWT_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;
  if (!accessSecret || !refreshSecret) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be set in server .env');
  }
  const id = String(userId);
  const accessToken = jwt.sign({ id }, accessSecret, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ id }, refreshSecret, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

const cookieOpts = (maxAge) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  // 'lax' works reliably with Vite dev proxy (localhost:3000 → :5000); use 'strict' only in production if you prefer
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge
});

const setCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, cookieOpts(15 * 60 * 1000));
  res.cookie('refreshToken', refreshToken, cookieOpts(7 * 24 * 60 * 60 * 1000));
};

async function uniqueUsernameFromEmail(email) {
  const raw = (email.split('@')[0] || 'user').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24) || 'user';
  for (let i = 0; i < 8; i++) {
    const suffix = crypto.randomBytes(3).toString('hex');
    const candidate = `${raw}_${suffix}`;
    const taken = await User.findOne({ username: candidate });
    if (!taken) return candidate;
  }
  return `${raw}_${crypto.randomBytes(6).toString('hex')}`;
}

exports.signup = async (req, res) => {
  try {
    const { name, email, password, dob, gender } = req.body;

    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const username = await uniqueUsernameFromEmail(email);

    user = await User.create({
      name,
      username,
      email,
      password,
      dob,
      gender
    });

    const { accessToken, refreshToken } = generateTokens(user._id);
    setCookies(res, accessToken, refreshToken);

    res.status(201).json({
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      avatar: user.avatar
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || 'field';
      return res.status(400).json({ message: `${field} is already taken` });
    }
    if (error.message && error.message.includes('JWT_')) {
      return res.status(500).json({ message: 'Server misconfiguration: set JWT_SECRET and JWT_REFRESH_SECRET in .env' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const { accessToken, refreshToken } = generateTokens(user._id);
    setCookies(res, accessToken, refreshToken);

    res.status(200).json({
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      avatar: user.avatar
    });
  } catch (error) {
    if (error.message && error.message.includes('JWT_')) {
      return res.status(500).json({ message: 'Server misconfiguration: set JWT_SECRET and JWT_REFRESH_SECRET in .env' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const userPayload = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  avatar: user.avatar
});

/**
 * Always 200 — avoids guest browsers logging 401 on every page load.
 * Refreshes tokens when the access token is expired but refresh is valid.
 */
exports.getSession = async (req, res) => {
  const sendGuest = () => {
    if (!res.headersSent) res.status(200).json({ user: null });
  };

  try {
    const accessSecret = process.env.JWT_SECRET;
    const refreshSecret = process.env.JWT_REFRESH_SECRET;
    if (!accessSecret || !refreshSecret) {
      return sendGuest();
    }

    if (mongoose.connection.readyState !== 1) {
      return sendGuest();
    }

    const cookies = req.cookies || {};

    let userId = null;

    if (cookies.accessToken) {
      try {
        const decoded = jwt.verify(cookies.accessToken, accessSecret);
        if (decoded?.id != null) userId = String(decoded.id);
      } catch {
        userId = null;
      }
    }

    if (!userId && cookies.refreshToken) {
      try {
        const decoded = jwt.verify(cookies.refreshToken, refreshSecret);
        const rid = decoded?.id != null ? String(decoded.id) : '';
        if (rid && mongoose.Types.ObjectId.isValid(rid)) {
          const { accessToken, refreshToken } = generateTokens(rid);
          setCookies(res, accessToken, refreshToken);
          userId = rid;
        }
      } catch {
        userId = null;
      }
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return sendGuest();
    }

    const user = await User.findById(userId).select('-password').lean();
    if (!user) {
      return sendGuest();
    }

    if (!res.headersSent) {
      return res.status(200).json({ user: userPayload(user) });
    }
  } catch (err) {
    console.error('[getSession]', err.message || err);
    sendGuest();
  }
};

exports.getMe = async (req, res) => {
  res.status(200).json(userPayload(req.user));
};

exports.logout = (req, res) => {
  const clear = { httpOnly: true, expires: new Date(0), sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax' };
  res.cookie('accessToken', '', clear);
  res.cookie('refreshToken', '', clear);
  res.status(200).json({ message: 'Logged out successfully' });
};

exports.refresh = (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  
  if (!refreshToken) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(decoded.id);
    
    setCookies(res, accessToken, newRefreshToken);
    res.status(200).json({ message: 'Token refreshed' });
  } catch (error) {
    res.status(401).json({ message: 'Invalid refresh token' });
  }
};
