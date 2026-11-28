const express = require('express');
const router = express.Router();
const { getChatMessages } = require('../controllers/messageController');

router.get('/:chatId', getChatMessages);

module.exports = router;
