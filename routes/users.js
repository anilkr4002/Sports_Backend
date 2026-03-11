const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { auth, requireOwner, scopeToCollege } = require('../middleware/auth');

router.use(auth, scopeToCollege);

// Get all users in same college (owner only)
router.get('/', requireOwner, async (req, res) => {
  try {
    const users = await User.find({ collegeId: req.collegeId }).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Add editor
router.post('/add-editor', requireOwner, async (req, res) => {
  try {
    const { email, phone, name } = req.body;
    if (!name) return res.status(400).json({ message: 'Name required' });
    if (!email && !phone) return res.status(400).json({ message: 'Email or phone required' });

    let user = email
      ? await User.findOne({ email: email.toLowerCase(), collegeId: req.collegeId })
      : await User.findOne({ phone, collegeId: req.collegeId });

    if (user) {
      user.role = 'editor';
      await user.save();
    } else {
      user = new User({ name, email: email?.toLowerCase(), phone, role: 'editor', collegeId: req.collegeId, createdBy: req.user._id });
      await user.save();
    }
    res.json({ message: 'Editor added', user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Change role
router.patch('/:id/role', requireOwner, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['viewer', 'editor'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    const user = await User.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'owner') return res.status(400).json({ message: 'Cannot change owner role' });
    user.role = role;
    await user.save();
    res.json({ message: 'Role updated', user });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete user
router.delete('/:id', requireOwner, async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'owner') return res.status(400).json({ message: 'Cannot delete owner' });
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
