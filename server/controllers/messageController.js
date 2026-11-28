const Message = require('../models/Message');

// @desc    Get all messages for a chat room
// @route   GET /api/messages/:chatId
const getChatMessages = async (req, res) => {
  try {
    const messages = await Message.find({ chatId: req.params.chatId }).sort({
      createdAt: 1,
    });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Messages load nahi ho paye.' });
  }
};

module.exports = { getChatMessages };
