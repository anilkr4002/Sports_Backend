const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const Team = require('../models/Team');
const { auth, requireEditor, scopeToCollege } = require('../middleware/auth');

router.use(auth, scopeToCollege);

const teamUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const csvExts = ['.csv', '.xlsx', '.xls'];
      const ext = path.extname(file.originalname).toLowerCase();
      const dir = csvExts.includes(ext) ? 'uploads/csv' : (file.fieldname === 'logo' ? 'uploads/logos' : 'uploads/avatars');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname))
  }),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Get all teams
router.get('/:year', async (req, res) => {
  try {
    const teams = await Team.find({ year: parseInt(req.params.year), collegeId: req.collegeId }).sort({ name: 1 });
    res.json(teams);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Get single team
router.get('/:year/:id', async (req, res) => {
  try {
    const team = await Team.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!team) return res.status(404).json({ message: 'Team not found' });
    res.json(team);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Create team
router.post('/:year', requireEditor, teamUpload.fields([{ name: 'logo', maxCount: 1 }, { name: 'captainPhoto', maxCount: 1 }]), async (req, res) => {
  try {
    const { name, captainName } = req.body;
    if (!name) return res.status(400).json({ message: 'Team name required' });
    const team = new Team({
      year: parseInt(req.params.year), name, captainName, collegeId: req.collegeId, createdBy: req.user._id,
      logo: req.files?.logo?.[0] ? `/uploads/logos/${req.files.logo[0].filename}` : null,
      captainPhoto: req.files?.captainPhoto?.[0] ? `/uploads/avatars/${req.files.captainPhoto[0].filename}` : null,
    });
    await team.save();
    res.status(201).json(team);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Upload teams via CSV
router.post('/:year/upload', requireEditor, teamUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    const year = parseInt(req.params.year);
    const teams = rows.map(row => ({
      year, collegeId: req.collegeId, createdBy: req.user._id,
      name: String(row.name || row.Name || row.team || row.Team || Object.values(row)[0]),
      captainName: String(row.captain || row.Captain || row.captainName || ''),
    }));
    await Team.insertMany(teams);
    fs.unlinkSync(req.file.path);
    res.json({ message: `${teams.length} teams imported` });
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: err.message });
  }
});

// Upload players via CSV
router.post('/:year/:id/players/upload', requireEditor, teamUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const raw = XLSX.utils.sheet_to_json(sheet, { defval: '', header: 1 });
    if (raw.length < 2) return res.status(400).json({ message: 'File is empty' });

    const headers = raw[0].map(h => String(h).trim()).filter(h => h);
    const dataRows = raw.slice(1).filter(row => row.some(c => c !== ''));

    const team = await Team.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!team) return res.status(404).json({ message: 'Team not found' });

    const players = dataRows.map((row, i) => {
      const data = {};
      headers.forEach((h, idx) => { data[h] = row[idx] !== undefined ? String(row[idx]) : ''; });
      return {
        playerId: data.id || data.ID || data.playerId || String(team.players.length + i + 1),
        name: data.name || data.Name || data.playerName || String(Object.values(data)[0]),
        serialNo: team.players.length + i + 1, data,
      };
    });

    team.players.push(...players);
    team.columns = headers;
    await team.save();
    fs.unlinkSync(req.file.path);
    res.json({ message: `${players.length} players added`, team });
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: err.message });
  }
});

// Add single player
router.post('/:year/:id/players', requireEditor, async (req, res) => {
  try {
    const { name, playerId, data } = req.body;
    const team = await Team.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!team) return res.status(404).json({ message: 'Team not found' });
    team.players.push({ name, playerId, data, serialNo: team.players.length + 1 });
    await team.save();
    res.json(team);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Edit player
router.patch('/:year/:id/players/:playerId', requireEditor, async (req, res) => {
  try {
    const team = await Team.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!team) return res.status(404).json({ message: 'Team not found' });
    const player = team.players.id(req.params.playerId);
    if (!player) return res.status(404).json({ message: 'Player not found' });
    const { name, playerId } = req.body;
    if (name) player.name = name;
    if (playerId !== undefined) player.playerId = playerId;
    await team.save();
    res.json(team);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete player
router.delete('/:year/:id/players/:playerId', requireEditor, async (req, res) => {
  try {
    const team = await Team.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!team) return res.status(404).json({ message: 'Team not found' });
    team.players = team.players.filter(p => p._id.toString() !== req.params.playerId);
    await team.save();
    res.json({ message: 'Player deleted', team });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Update team points
router.patch('/:year/:id/points', requireEditor, async (req, res) => {
  try {
    const team = await Team.findOneAndUpdate({ _id: req.params.id, collegeId: req.collegeId }, { totalPoints: req.body.points }, { new: true });
    res.json(team);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Update team info
router.patch('/:year/:id', requireEditor, teamUpload.fields([{ name: 'logo', maxCount: 1 }, { name: 'captainPhoto', maxCount: 1 }]), async (req, res) => {
  try {
    const team = await Team.findOne({ _id: req.params.id, collegeId: req.collegeId });
    if (!team) return res.status(404).json({ message: 'Team not found' });
    if (req.body.name) team.name = req.body.name;
    if (req.body.captainName !== undefined) team.captainName = req.body.captainName;
    if (req.files?.logo?.[0]) team.logo = `/uploads/logos/${req.files.logo[0].filename}`;
    if (req.files?.captainPhoto?.[0]) team.captainPhoto = `/uploads/avatars/${req.files.captainPhoto[0].filename}`;
    await team.save();
    res.json(team);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete team
router.delete('/:year/:id', requireEditor, async (req, res) => {
  try {
    await Team.findOneAndDelete({ _id: req.params.id, collegeId: req.collegeId });
    res.json({ message: 'Team deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
