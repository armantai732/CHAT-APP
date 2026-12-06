
import mongoose from "mongoose";
import User from "../models/User.js";

// @desc    Search users by username
// @route   GET /api/users/search?q=...&excludeId=...
export const searchUsersByUsername = async (req, res) => {
  try {
    const q = (req.query.q || "").toLowerCase().trim();
    const excludeId = req.query.excludeId;

    if (!q) return res.json([]);

    const filter = {
      username: { $regex: q, $options: "i" },
    };

    if (
      excludeId &&
      mongoose.Types.ObjectId.isValid(excludeId)
    ) {
      filter._id = { $ne: excludeId };
    }

    const users = await User.find(filter)
      .select("_id username name about avatar")
      .limit(10);

    res.json(users);
  } catch (error) {
    console.error("User Search Error:", error.message);

    res.status(500).json({
      message: "User search me error aaya.",
    });
  }
};

// @desc    Get user profile by ID from DB
// @route   GET /api/users/:id
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User nahi mila.",
      });
    }

    res.json(user);
  } catch (error) {
    console.error("Get User Error:", error.message);

    res.status(500).json({
      message: "Profile fetch karne me error aaya.",
    });
  }
};

// @desc    Update user profile (name, username, about, avatar) in DB
// @route   PUT /api/users/:id
export const updateUserProfile = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        message: "User nahi mila.",
      });
    }

    const { name, username, about, avatar } = req.body;

    if (username !== undefined) {
      const cleanUsername = String(username)
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "");

      if (!cleanUsername) {
        return res.status(400).json({
          message: "Valid username daalein.",
        });
      }

      const taken = await User.findOne({
        username: cleanUsername,
        _id: { $ne: id },
      });

      if (taken) {
        return res.status(409).json({
          message: "Ye username pehle se kisi aur ne le rakha hai.",
        });
      }

      user.username = cleanUsername;
    }

    if (name !== undefined) {
      const cleanName = String(name).trim();

      if (!cleanName) {
        return res.status(400).json({
          message: "Full Name khali nahi ho sakta.",
        });
      }

      user.name = cleanName;
    }

    if (about !== undefined) {
      user.about = String(about).trim();
    }

    if (avatar !== undefined && String(avatar).trim() !== "") {
      user.avatar = String(avatar).trim();
    }

    const updated = await user.save();

    res.json({
      user: {
        _id: updated._id,
        username: updated.username,
        name: updated.name,
        email: updated.email,
        about: updated.about,
        avatar: updated.avatar,
      },
    });
  } catch (error) {
    console.error("Update Profile Error:", error.message);

    res.status(500).json({
      message: "Profile update karne me error aaya.",
    });
  }
};







// @desc Get block status
// @route GET /api/users/:id/block-status
export const getBlockStatus = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const targetUserId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const user = await User.findById(currentUserId);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const isBlocked = user.blockedUsers.some(
      (id) => id.toString() === targetUserId
    );

    res.json({ isBlocked });
  } catch (error) {
    console.error("Get Block Status Error:", error);
    res.status(500).json({ message: "Block status error." });
  }
};

// @desc Block user
// @route POST /api/users/:id/block
export const blockUser = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const targetUserId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    if (currentUserId.toString() === targetUserId) {
      return res.status(400).json({ message: "You cannot block yourself." });
    }

    const targetUser = await User.findById(targetUserId);

    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    await User.findByIdAndUpdate(currentUserId, {
      $addToSet: { blockedUsers: targetUserId },
    });

    res.json({ message: "User blocked successfully." });
  } catch (error) {
    console.error("Block User Error:", error);
    res.status(500).json({ message: "Unable to block user." });
  }
};

// @desc Unblock user
// @route DELETE /api/users/:id/block
export const unblockUser = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const targetUserId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    await User.findByIdAndUpdate(currentUserId, {
      $pull: { blockedUsers: targetUserId },
    });

    res.json({ message: "User unblocked successfully." });
  } catch (error) {
    console.error("Unblock User Error:", error);
    res.status(500).json({ message: "Unable to unblock user." });
  }
};
