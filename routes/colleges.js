const express = require('express');
const router = express.Router();
const College = require('../models/College');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { auth, requireOwner } = require('../middleware/auth');

const generateToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });

// Register a new college + owner account
router.post('/register', async (req, res) => {
  try {
    const { collegeName, address, ownerName, email, phone, password } = req.body;
    if (!collegeName || !ownerName) return res.status(400).json({ message: 'College name and owner name are required' });
    if (!email && !phone) return res.status(400).json({ message: 'Email or phone required' });
    if (!password) return res.status(400).json({ message: 'Password required' });

    // Check user doesn't already exist
    const existingUser = email
      ? await User.findOne({ email: email.toLowerCase() })
      : await User.findOne({ phone });
    if (existingUser) return res.status(400).json({ message: 'An account with this email/phone already exists' });

    // Create college first
    const college = new College({ name: collegeName, address });
    await college.save();

    // Create owner user linked to college
    const user = new User({
      name: ownerName,
      email: email ? email.toLowerCase() : undefined,
      phone,
      password,
      role: 'owner',
      collegeId: college._id,
      emailVerified: true, // For production, send email verification
    });
    await user.save();

    // Link owner to college
    college.ownerId = user._id;
    await college.save();

    const token = generateToken(user._id);
    res.status(201).json({
      token,
      college: { id: college._id, name: college.name, collegeId: college.collegeId },
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// Get college by 6-digit ID (public - for viewer login)
router.get('/find/:collegeId', async (req, res) => {
  try {
    const college = await College.findOne({ 
      collegeId: req.params.collegeId.toUpperCase(), 
      isActive: true 
    }).select('name collegeId logo address');
    if (!college) return res.status(404).json({ message: 'No institute found with this ID' });
    res.json(college);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get current user's college info
router.get('/mine', auth, async (req, res) => {
  try {
    const college = await College.findById(req.user.collegeId);
    if (!college) return res.status(404).json({ message: 'College not found' });
    res.json(college);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update college info (owner only)
router.patch('/mine', auth, requireOwner, async (req, res) => {
  try {
    const { name, address } = req.body;
    const college = await College.findByIdAndUpdate(
      req.user.collegeId,
      { name, address },
      { new: true }
    );
    res.json(college);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
