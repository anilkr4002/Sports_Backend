const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: 'No token provided' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = await User.findById(decoded.userId).select('-password');
    if (!user || !user.isActive) return res.status(401).json({ message: 'Invalid or expired session' });

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Session expired. Please login again.' });
  }
};

const requireEditor = (req, res, next) => {
  if (!['editor', 'owner'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Editor access required' });
  }
  next();
};

const requireOwner = (req, res, next) => {
  if (req.user.role !== 'owner') {
    return res.status(403).json({ message: 'Owner access required' });
  }
  next();
};

// Ensure requests are scoped to user's college
const scopeToCollege = (req, res, next) => {
  if (!req.user.collegeId) {
    return res.status(403).json({ message: 'No institute associated with your account' });
  }
  req.collegeId = req.user.collegeId;
  next();
};

module.exports = { auth, requireEditor, requireOwner, scopeToCollege };
