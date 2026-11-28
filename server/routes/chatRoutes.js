const express = require('express');
const router = express.Router();
const { createOrGetDirectChat, getUserChats } = require('../controllers/chatController');

router.post('/direct', createOrGetDirectChat);
router.get('/:userId', getUserChats);

module.exports = router;
