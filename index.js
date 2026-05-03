const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true
  }
});

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

// Routes
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/pins', require('./routes/pins'));
app.use('/api/v1/boards', require('./routes/boards'));
app.use('/api/v1/search', require('./routes/search'));
app.use('/api/v1/notifications', require('./routes/notifications'));

// Socket.io
const onlineUsers = new Map();

io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId;
  if (userId) {
    onlineUsers.set(userId, socket.id);
    console.log(`User connected: ${userId}`);
  }

  socket.on('disconnect', () => {
    if (userId) {
      onlineUsers.delete(userId);
      console.log(`User disconnected: ${userId}`);
    }
  });
});

// Make io and onlineUsers available in routes/controllers
app.set('io', io);
app.set('onlineUsers', onlineUsers);

// ====================== SERVER START ======================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.error('❌ MONGO_URI is not set in environment (.env)');
      process.exit(1);
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB Connected');

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
};

// Handle "Port already in use" gracefully
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use.`);
    console.log('💡 Stop the other process using this port, or set PORT in .env');
    process.exit(1);
  } else {
    console.error('Server error:', err);
  }
});

startServer();
