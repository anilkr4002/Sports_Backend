const express = require('express');
const router = express.Router();
const Sport = require('../models/Sport');
const { auth, requireEditor, scopeToCollege } = require('../middleware/auth');

router.use(auth, scopeToCollege);

router.get('/:year', async (req, res) => {
  try {
    const sports = await Sport.find({ year: parseInt(req.params.year), collegeId: req.collegeId }).sort({ name: 1 });
    res.json(sports);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:year/:id', async (req, res) => {
  try {
    const sport = await Sport.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!sport) return res.status(404).json({ message: 'Sport not found' });
    res.json(sport);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:year', requireEditor, async (req, res) => {
  try {
    const { name, icon, description } = req.body;
    const sport = new Sport({ year: parseInt(req.params.year), name, icon, description, collegeId: req.collegeId, createdBy: req.user._id });
    await sport.save();
    res.status(201).json(sport);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:year/:id/results', requireEditor, async (req, res) => {
  try {
    const sport = await Sport.findOneAndUpdate({ _id: req.params.id, collegeId: req.collegeId }, { teamResults: req.body.teamResults }, { new: true });
    res.json(sport);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:year/:id/valuable-players', requireEditor, async (req, res) => {
  try {
    const sport = await Sport.findOneAndUpdate({ _id: req.params.id, collegeId: req.collegeId }, { valuablePlayers: req.body.valuablePlayers }, { new: true });
    res.json(sport);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:year/:id', requireEditor, async (req, res) => {
  try {
    await Sport.findOneAndDelete({ _id: req.params.id, collegeId: req.collegeId });
    res.json({ message: 'Sport deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
