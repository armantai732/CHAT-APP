const formatBytes = (bytes) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

// @desc    Upload photo, video, or document file
// @route   POST /api/upload
const uploadMediaFile = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Koi file select nahi ki gayi.' });
  }

  const mime = req.file.mimetype || '';
  let fileType = 'file';
  if (mime.startsWith('image/')) {
    fileType = 'image';
  } else if (mime.startsWith('video/')) {
    fileType = 'video';
  }

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const fileUrl = `${baseUrl}/uploads/${req.file.filename}`;

  res.status(201).json({
    fileUrl,
    fileType,
    fileName: req.file.originalname,
    fileSize: formatBytes(req.file.size),
  });
};

module.exports = { uploadMediaFile };
