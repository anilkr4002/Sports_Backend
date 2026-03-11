const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const fs = require('fs');
const AuctionItem = require('../models/AuctionItem');
const { auth, requireEditor, scopeToCollege } = require('../middleware/auth');
const { uploadCSV } = require('../middleware/upload');

// All routes require auth + college scope
router.use(auth, scopeToCollege);

// Get auction list by year (college-scoped)
router.get('/:year', async (req, res) => {
  try {
    const items = await AuctionItem.find({ year: parseInt(req.params.year), collegeId: req.collegeId }).sort({ serialNo: 1 });
    res.json(items);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Add single item manually
router.post('/:year', requireEditor, async (req, res) => {
  try {
    const { data, columns } = req.body;
    const year = parseInt(req.params.year);
    const count = await AuctionItem.countDocuments({ year, collegeId: req.collegeId });
    const item = new AuctionItem({ year, data, columns, serialNo: count + 1, createdBy: req.user._id, collegeId: req.collegeId });
    await item.save();
    res.status(201).json(item);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Upload CSV/Excel
// router.post('/:year/upload', requireEditor, uploadCSV.single('file'), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

//     const workbook = XLSX.readFile(req.file.path);
//     const sheet = workbook.Sheets[workbook.SheetNames[0]];
//     const raw = XLSX.utils.sheet_to_json(sheet, { defval: '', header: 1 });

//     if (raw.length < 2) return res.status(400).json({ message: 'File is empty or has no data rows' });

//     // First row = headers
//     const headers = raw[0].map(h => String(h).trim()).filter(h => h);
//     // Skip rows that are entirely empty or look like headers again
//     const dataRows = raw.slice(1).filter(row => row.some(cell => cell !== ''));

//     const year = parseInt(req.params.year);
//     const existing = await AuctionItem.countDocuments({ year, collegeId: req.collegeId });

//     const items = dataRows.map((row, i) => {
//       const data = {};
//       headers.forEach((h, idx) => { data[h] = row[idx] !== undefined ? String(row[idx]) : ''; });
//       return { year, serialNo: existing + i + 1, columns: headers, data, createdBy: req.user._id, collegeId: req.collegeId };
//     });

//     await AuctionItem.insertMany(items);
//     fs.unlinkSync(req.file.path);
//     res.json({ message: `${items.length} items imported`, count: items.length, columns: headers });
//   } catch (err) {
//     if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
//     res.status(500).json({ message: err.message });
//   }
// });

// Upload CSV/Excel (FIXED STABLE VERSION)
router.post('/:year/upload', requireEditor, uploadCSV.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const workbook = XLSX.readFile(req.file.path, {
      raw: false,
      defval: '',
      blankrows: false
    });

    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    // AUTO header detection
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    if (!rows || rows.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'File is empty' });
    }

    const year = parseInt(req.params.year);
    const existing = await AuctionItem.countDocuments({ year, collegeId: req.collegeId });

    const columns = Object.keys(rows[0]);

    const items = rows.map((row, i) => ({
      year,
      serialNo: existing + i + 1,
      columns,
      data: row,
      createdBy: req.user._id,
      collegeId: req.collegeId
    }));

    await AuctionItem.insertMany(items);
    fs.unlinkSync(req.file.path);

    res.json({
      message: `${items.length} items imported`,
      count: items.length,
      columns
    });

  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: `Parse error: ${err.message}` });
  }
});

// Delete item
router.delete('/:year/:id', requireEditor, async (req, res) => {
  try {
    await AuctionItem.findOneAndDelete({ _id: req.params.id, collegeId: req.collegeId });
    res.json({ message: 'Item deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Clear all items for year
router.delete('/:year', requireEditor, async (req, res) => {
  try {
    await AuctionItem.deleteMany({ year: parseInt(req.params.year), collegeId: req.collegeId });
    res.json({ message: 'All items cleared' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;



// const express = require('express');
// const router = express.Router();
// const XLSX = require('xlsx');
// const fs = require('fs');
// const AuctionItem = require('../models/AuctionItem');
// const { auth, requireEditor, scopeToCollege } = require('../middleware/auth');
// const { uploadCSV } = require('../middleware/upload');

// // All routes require auth + college scope
// router.use(auth, scopeToCollege);

// // Get auction list by year
// router.get('/:year', async (req, res) => {
//   try {
//     const items = await AuctionItem
//       .find({ year: parseInt(req.params.year), collegeId: req.collegeId })
//       .sort({ serialNo: 1 })
//       .lean(); // .lean() returns plain JS objects, no Mongoose Map weirdness
//     res.json(items);
//   } catch (err) { res.status(500).json({ message: err.message }); }
// });

// // Add single item manually
// router.post('/:year', requireEditor, async (req, res) => {
//   try {
//     const { data, columns } = req.body;
//     const year = parseInt(req.params.year);
//     const count = await AuctionItem.countDocuments({ year, collegeId: req.collegeId });
//     const item = new AuctionItem({
//       year, data, columns,
//       serialNo: count + 1,
//       createdBy: req.user._id,
//       collegeId: req.collegeId,
//     });
//     await item.save();
//     res.status(201).json(item.toObject());
//   } catch (err) { res.status(500).json({ message: err.message }); }
// });

// // Update single item
// router.patch('/:year/:id', requireEditor, async (req, res) => {
//   try {
//     const { data } = req.body;
//     const item = await AuctionItem.findOneAndUpdate(
//       { _id: req.params.id, collegeId: req.collegeId },
//       { $set: { data } },
//       { new: true }
//     ).lean();
//     if (!item) return res.status(404).json({ message: 'Item not found' });
//     res.json(item);
//   } catch (err) { res.status(500).json({ message: err.message }); }
// });

// // Upload CSV/Excel - fixed parser
// router.post('/:year/upload', requireEditor, uploadCSV.single('file'), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

//     const workbook = XLSX.readFile(req.file.path, { 
//       cellDates: false,
//       raw: false,         // format all values as strings
//       defval: '',
//     });
//     const sheet = workbook.Sheets[workbook.SheetNames[0]];

//     // Use sheet_to_json with header:1 to get raw arrays, giving us full control
//     const rawRows = XLSX.utils.sheet_to_json(sheet, {
//       header: 1,
//       defval: '',
//       blankrows: false,   // skip entirely blank rows
//       raw: false,         // always return formatted strings
//     });

//     if (!rawRows || rawRows.length < 1) {
//       fs.unlinkSync(req.file.path);
//       return res.status(400).json({ message: 'File appears empty' });
//     }

//     // Find the actual header row — first row where most cells are non-empty strings
//     // (handles files where row 0 might be a title and row 1 is real headers)
//     let headerRowIdx = 0;
//     for (let i = 0; i < Math.min(5, rawRows.length); i++) {
//       const nonEmpty = rawRows[i].filter(c => c !== '' && c !== null && c !== undefined);
//       if (nonEmpty.length >= 2) { headerRowIdx = i; break; }
//     }

//     const rawHeaders = rawRows[headerRowIdx];
    
//     // Clean headers: trim whitespace, replace empty/null with positional fallback
//     const headers = rawHeaders.map((h, idx) => {
//       const s = String(h ?? '').trim();
//       return s || `Col_${idx + 1}`;
//     });

//     // Filter out trailing empty header columns
//     const lastNonEmpty = headers.reduce((last, h, i) => h !== `Col_${i + 1}` || rawRows.slice(headerRowIdx + 1).some(r => r[i]) ? i : last, -1);
//     const usedHeaders = headers.slice(0, lastNonEmpty + 1);
//     const usedCount = usedHeaders.length;

//     if (usedCount === 0) {
//       fs.unlinkSync(req.file.path);
//       return res.status(400).json({ message: 'Could not detect column headers in file' });
//     }

//     // Data rows: everything after header row, skip blank rows
//     const dataRows = rawRows.slice(headerRowIdx + 1).filter(row => {
//       if (!row || row.length === 0) return false;
//       return row.slice(0, usedCount).some(cell => cell !== '' && cell !== null && cell !== undefined);
//     });

//     if (dataRows.length === 0) {
//       fs.unlinkSync(req.file.path);
//       return res.status(400).json({ message: 'No data rows found after header' });
//     }

//     const year = parseInt(req.params.year);
//     const existing = await AuctionItem.countDocuments({ year, collegeId: req.collegeId });

//     const items = dataRows.map((row, i) => {
//       const data = {};
//       usedHeaders.forEach((header, colIdx) => {
//         const raw = row[colIdx];
//         data[header] = (raw !== null && raw !== undefined) ? String(raw).trim() : '';
//       });
//       return {
//         year,
//         serialNo: existing + i + 1,
//         columns: usedHeaders,
//         data,
//         createdBy: req.user._id,
//         collegeId: req.collegeId,
//       };
//     });

//     await AuctionItem.insertMany(items);
//     fs.unlinkSync(req.file.path);

//     res.json({
//       message: `${items.length} items imported successfully`,
//       count: items.length,
//       columns: usedHeaders,
//       preview: items.slice(0, 3).map(it => it.data), // send first 3 rows as preview
//     });
//   } catch (err) {
//     console.error('Auction upload error:', err);
//     if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
//     res.status(500).json({ message: `Parse error: ${err.message}` });
//   }
// });

// // Delete single item
// router.delete('/:year/:id', requireEditor, async (req, res) => {
//   try {
//     await AuctionItem.findOneAndDelete({ _id: req.params.id, collegeId: req.collegeId });
//     res.json({ message: 'Item deleted' });
//   } catch (err) { res.status(500).json({ message: err.message }); }
// });

// // Clear all items for year
// router.delete('/:year', requireEditor, async (req, res) => {
//   try {
//     const result = await AuctionItem.deleteMany({ year: parseInt(req.params.year), collegeId: req.collegeId });
//     res.json({ message: `${result.deletedCount} items cleared` });
//   } catch (err) { res.status(500).json({ message: err.message }); }
// });

// module.exports = router;