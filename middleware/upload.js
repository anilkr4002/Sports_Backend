const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = (dest) => multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = `uploads/${dest}`;
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const csvFilter = (req, file, cb) => {
  const allowed = ['.csv', '.xlsx', '.xls'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('Only CSV/Excel files allowed'), false);
};

const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) cb(null, true);
  else cb(new Error('Only image files allowed'), false);
};

const mediaFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) cb(null, true);
  else cb(new Error('Only image/video files allowed'), false);
};

exports.uploadCSV = multer({ storage: storage('csv'), fileFilter: csvFilter, limits: { fileSize: 10 * 1024 * 1024 } });
exports.uploadAvatar = multer({ storage: storage('avatars'), fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } });
exports.uploadLogo = multer({ storage: storage('logos'), fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } });
exports.uploadMedia = multer({
  storage: storage('media'),
  fileFilter: mediaFilter,
  limits: { fileSize: 50 * 1024 * 1024 }
});
