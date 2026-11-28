const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { uploadMediaFile } = require('../controllers/uploadController');

router.post('/', upload.single('file'), uploadMediaFile);

module.exports = router;
