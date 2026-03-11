const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();

// Create upload directories
['uploads', 'uploads/avatars', 'uploads/logos', 'uploads/media', 'uploads/csv'].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/colleges', require('./routes/colleges'));
app.use('/api/users', require('./routes/users'));
app.use('/api/auction', require('./routes/auction'));
app.use('/api/teams', require('./routes/teams'));
app.use('/api/sports', require('./routes/sports'));
app.use('/api/results', require('./routes/results'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/trending', require('./routes/trending'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sports_tournament';
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected');
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => { console.error('MongoDB error:', err); process.exit(1); });

module.exports = app;
