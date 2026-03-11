const express = require('express');
const router = express.Router();
const fs = require('fs');
const Trending = require('../models/Trending');
const { auth, requireEditor, scopeToCollege } = require('../middleware/auth');
const { uploadMedia } = require('../middleware/upload');

router.use(auth, scopeToCollege);

router.get('/:year', async (req, res) => {
  try {
    const items = await Trending.find({ year: parseInt(req.params.year), collegeId: req.collegeId })
      .populate('createdBy', 'name').sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:year', requireEditor, uploadMedia.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const { title, description, tags } = req.body;
    const type = req.file.mimetype.startsWith('video/') ? 'video' : 'image';
    if (type === 'video' && req.file.size > 50 * 1024 * 1024) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Video exceeds 50MB limit' });
    }
    const item = new Trending({
      year: parseInt(req.params.year), title, description, type, url: `/uploads/media/${req.file.filename}`,
      fileSize: req.file.size, tags: tags ? JSON.parse(tags) : [], createdBy: req.user._id, collegeId: req.collegeId
    });
    await item.save();
    const populated = await item.populate('createdBy', 'name');
    res.status(201).json(populated);
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:year/:id/interact', async (req, res) => {
  try {
    const { action } = req.body;
    const update = action === 'like' ? { $inc: { likes: 1 } } : { $inc: { views: 1 } };
    const item = await Trending.findOneAndUpdate({ _id: req.params.id, collegeId: req.collegeId }, update, { new: true });
    res.json(item);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:year/:id', requireEditor, async (req, res) => {
  try {
    const item = await Trending.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!item) return res.status(404).json({ message: 'Not found' });
    const filePath = '.' + item.url;
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await Trending.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
