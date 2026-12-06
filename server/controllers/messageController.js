
import Message from "../models/Message.js";

// @desc    Get all messages for a chat room
// @route   GET /api/messages/:chatId
export const getChatMessages = async (req, res) => {
  try {
    const messages = await Message.find({
      chatId: req.params.chatId,
    }).sort({
      createdAt: 1,
    });

    res.json(messages);
  } catch (error) {
    console.error("Get Chat Messages Error:", error.message);

    res.status(500).json({
      message: "Messages load nahi ho paye.",
    });
  }
};
