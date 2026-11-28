const Chat = require('../models/Chat');

// @desc    Create or get direct chat between 2 users
// @route   POST /api/chats/direct
const createOrGetDirectChat = async (req, res) => {
  try {
    const { userId, targetUserId } = req.body;

    if (!userId || !targetUserId || userId === targetUserId) {
      return res.status(400).json({ message: 'Valid user IDs chahiye.' });
    }

    let chat = await Chat.findOne({
      participants: { $all: [userId, targetUserId], $size: 2 },
    }).populate('participants', '_id username name avatar');

    if (!chat) {
      chat = await Chat.create({
        participants: [userId, targetUserId],
      });
      chat = await chat.populate('participants', '_id username name avatar');
    }

    res.json(chat);
  } catch (error) {
    res.status(500).json({ message: 'Direct chat open karne me error aaya.' });
  }
};

// @desc    Get all chats for a user
// @route   GET /api/chats/:userId
const getUserChats = async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.params.userId })
      .populate('participants', '_id username name avatar')
      .sort({ updatedAt: -1 });

    res.json(chats);
  } catch (error) {
    res.status(500).json({ message: 'Chats load nahi ho payin.' });
  }
};

module.exports = { createOrGetDirectChat, getUserChats };
