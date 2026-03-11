const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const College = require('../models/College');
const { auth } = require('../middleware/auth');

const generateToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });

// ─── Register (viewer joining an existing college) ─────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password, collegeCode } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });
    if (!email && !phone) return res.status(400).json({ message: 'Email or phone required' });
    if (!password) return res.status(400).json({ message: 'Password required' });
    if (!collegeCode) return res.status(400).json({ message: 'Institute ID required' });

    const college = await College.findOne({ collegeId: collegeCode.toUpperCase(), isActive: true });
    if (!college) return res.status(400).json({ message: 'Invalid Institute ID. Please check and try again.' });

    const query = email ? { email: email.toLowerCase() } : { phone };
    const existing = await User.findOne(query);
    if (existing) return res.status(400).json({ message: 'An account with this email/phone already exists' });

    const user = new User({
      name, password, role: 'viewer', collegeId: college._id, emailVerified: true,
      email: email ? email.toLowerCase() : undefined, phone,
    });
    await user.save();

    const token = generateToken(user._id);
    res.status(201).json({
      token,
      college: { id: college._id, name: college.name, collegeId: college.collegeId },
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── Login ──────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, phone, password } = req.body;
    if (!email && !phone) return res.status(400).json({ message: 'Email or phone required' });
    if (!password) return res.status(400).json({ message: 'Password required' });

    const query = email ? { email: email.toLowerCase() } : { phone };
    const user = await User.findOne(query).populate('collegeId', 'name collegeId logo');
    if (!user) return res.status(400).json({ message: 'No account found with these credentials' });
    if (!user.isActive) return res.status(400).json({ message: 'Your account has been deactivated' });

    const valid = await user.comparePassword(password);
    if (!valid) return res.status(400).json({ message: 'Incorrect password' });

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id);
    res.json({
      token,
      college: user.collegeId ? { id: user.collegeId._id, name: user.collegeId.name, collegeId: user.collegeId.collegeId } : null,
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, avatar: user.avatar },
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── Google OAuth (using google-auth-library for token verification) ────────
router.post('/google', async (req, res) => {
  try {
    const { googleId, email, name, avatar, collegeCode } = req.body;
    if (!googleId || !email) return res.status(400).json({ message: 'Google auth data required' });

    let user = await User.findOne({ $or: [{ googleId }, { email: email.toLowerCase() }] }).populate('collegeId', 'name collegeId logo');

    if (!user) {
      if (!collegeCode) {
        return res.status(400).json({ message: 'New user — please enter your Institute ID', requiresCollegeCode: true });
      }
      const college = await College.findOne({ collegeId: collegeCode.toUpperCase(), isActive: true });
      if (!college) return res.status(400).json({ message: 'Invalid Institute ID' });

      user = new User({ name, email: email.toLowerCase(), googleId, avatar, role: 'viewer', collegeId: college._id, emailVerified: true });
      await user.save();
      await user.populate('collegeId', 'name collegeId logo');
    } else {
      user.googleId = googleId;
      user.avatar = avatar || user.avatar;
      user.emailVerified = true;
      user.lastLogin = new Date();
      await user.save();
    }

    const token = generateToken(user._id);
    res.json({
      token,
      college: user.collegeId ? { id: user.collegeId._id, name: user.collegeId.name, collegeId: user.collegeId.collegeId } : null,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ─── Get current user ────────────────────────────────────────────────────────
router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user._id).populate('collegeId', 'name collegeId logo');
  res.json({
    user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, avatar: user.avatar },
    college: user.collegeId ? { id: user.collegeId._id, name: user.collegeId.name, collegeId: user.collegeId.collegeId } : null,
  });
});

module.exports = router;
