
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
