
import Chat from "../models/Chat.js";

// @desc    Create or get direct chat between 2 users
// @route   POST /api/chats/direct
export const createOrGetDirectChat = async (req, res) => {
  try {
    const { userId, targetUserId } = req.body;

    if (!userId || !targetUserId || userId === targetUserId) {
      return res.status(400).json({
        message: "Valid user IDs chahiye.",
      });
    }

    let chat = await Chat.findOne({
      participants: {
        $all: [userId, targetUserId],
        $size: 2,
      },
    }).populate("participants", "_id username name avatar");

    if (!chat) {
      chat = await Chat.create({
        participants: [userId, targetUserId],
      });

      chat = await chat.populate(
        "participants",
        "_id username name avatar"
      );
    }

    res.json(chat);
  } catch (error) {
    console.error("Create Direct Chat Error:", error.message);

    res.status(500).json({
      message: "Direct chat open karne me error aaya.",
    });
  }
};

// @desc    Get all chats for a user
// @route   GET /api/chats/:userId
export const getUserChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      participants: req.params.userId,
    })
      .populate("participants", "_id username name avatar")
      .sort({ updatedAt: -1 });

    res.json(chats);
  } catch (error) {
    console.error("Get User Chats Error:", error.message);

    res.status(500).json({
      message: "Chats load nahi ho payin.",
    });
  }
};
