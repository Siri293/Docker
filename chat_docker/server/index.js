const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const { Redis } = require('ioredis');

const PORT = process.env.PORT || 3000;
const REDIS_HOST = process.env.REDIS_HOST || 'redis';
const REDIS_PORT = process.env.REDIS_PORT || 6379;

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// serve static frontend
app.use(express.static('/app/public'));

// connect to redis (used by socket.io adapter)
const pubClient = new Redis({ host: REDIS_HOST, port: REDIS_PORT });
const subClient = pubClient.duplicate();
io.adapter(createAdapter(pubClient, subClient));

io.on('connection', (socket) => {
  console.log('user connected', socket.id);

  socket.on('join', (name) => {
    socket.data.name = name || 'Anonymous';
    socket.broadcast.emit('message', {
      from: 'Server',
      text: `${socket.data.name} joined the chat`,
      time: new Date().toISOString()
    });
  });

  socket.on('message', (msg) => {
    const payload = {
      from: socket.data.name || 'Anonymous',
      text: msg,
      time: new Date().toISOString()
    };
    io.emit('message', payload);
  });

  socket.on('disconnect', () => {
    io.emit('message', {
      from: 'Server',
      text: `${socket.data.name || 'A user'} left the chat`,
      time: new Date().toISOString()
    });
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
