const express = require('express');
const router = express.Router();
const Announcement = require('../models/Announcement');
const { auth, requireEditor, scopeToCollege } = require('../middleware/auth');

router.use(auth, scopeToCollege);

router.get('/:year', async (req, res) => {
  try {
    const items = await Announcement.find({ year: parseInt(req.params.year), collegeId: req.collegeId })
      .populate('createdBy', 'name').sort({ isPinned: -1, createdAt: -1 });
    res.json(items);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:year', requireEditor, async (req, res) => {
  try {
    const { title, content, venue, eventDate, type, isPinned } = req.body;
    const ann = new Announcement({ year: parseInt(req.params.year), title, content, venue, eventDate, type, isPinned, createdBy: req.user._id, collegeId: req.collegeId });
    await ann.save();
    const populated = await ann.populate('createdBy', 'name');
    res.status(201).json(populated);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:year/:id', requireEditor, async (req, res) => {
  try {
    const ann = await Announcement.findOneAndUpdate({ _id: req.params.id, collegeId: req.collegeId }, req.body, { new: true }).populate('createdBy', 'name');
    res.json(ann);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:year/:id', requireEditor, async (req, res) => {
  try {
    await Announcement.findOneAndDelete({ _id: req.params.id, collegeId: req.collegeId });
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
