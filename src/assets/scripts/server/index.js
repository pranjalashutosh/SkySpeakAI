require('dotenv').config();

const express = require('express');
const http = require('http');
const path = require('path');
const colors = require('ansi-colors');
const sttRouter = require('./api/stt');
const ttsRouter = require('./api/tts');

const app = express();
const server = http.Server(app);

const PORT = process.env.PORT || 3003;

// Middleware
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Static files
app.use('/assets', express.static(path.join(__dirname, '/../../../assets')));

// API routes
app.use('/api/stt', sttRouter);
app.use('/api/tts', ttsRouter);

// Main application
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '/../../../index.html'));
});

server.listen(PORT, () => {
    console.log(colors.green.bold(`\nListening on PORT ${PORT}`));
});
