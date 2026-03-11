const express = require('express');
const router = express.Router();
const Team = require('../models/Team');
const Sport = require('../models/Sport');
const { auth, requireEditor, scopeToCollege } = require('../middleware/auth');

router.use(auth, scopeToCollege);

router.get('/:year/overall', async (req, res) => {
  try {
    const teams = await Team.find({ year: parseInt(req.params.year), collegeId: req.collegeId })
      .select('name logo totalPoints captainName').sort({ totalPoints: -1 });
    const ranked = teams.map((t, i) => ({ ...t.toObject(), rank: i + 1 }));
    res.json(ranked);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:year/sport/:sportId', async (req, res) => {
  try {
    const sport = await Sport.findOne({ _id: req.params.sportId, collegeId: req.collegeId });
    if (!sport) return res.status(404).json({ message: 'Sport not found' });
    const sorted = [...sport.teamResults].sort((a, b) => b.points - a.points);
    res.json({ sport: { name: sport.name, icon: sport.icon }, results: sorted, valuablePlayers: sport.valuablePlayers });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:year/overall', requireEditor, async (req, res) => {
  try {
    const { standings } = req.body;
    await Promise.all(standings.map(s => Team.findOneAndUpdate({ _id: s.teamId, collegeId: req.collegeId }, { totalPoints: s.points })));
    res.json({ message: 'Standings updated' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
