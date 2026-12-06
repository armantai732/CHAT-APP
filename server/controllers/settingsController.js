
import mongoose from "mongoose";
import User from "../models/User.js";

// @desc    Get settings + blocked users for current user
// @route   GET /api/settings
export const getSettings = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select(
        "name username email about avatar settings blockedUsers.user blockedUsers.blockedAt"
      )
      .populate("blockedUsers.user", "name username avatar");

    if (!user) {
      return res.status(404).json({ message: "User nahi mila." });
    }

    const formattedBlocked = (user.blockedUsers || [])
      .filter((entry) => entry.user)
      .map((entry) => ({
        id: entry.user._id,
        name: entry.user.name,
        username: entry.user.username.startsWith("@")
          ? entry.user.username
          : `@${entry.user.username}`,
        avatar: entry.user.avatar,
        blockedAt: entry.blockedAt
          ? new Date(entry.blockedAt).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "",
      }));

    res.json({
      profile: {
        name: user.name,
        username: user.username.startsWith("@")
          ? user.username
          : `@${user.username}`,
        email: user.email,
        status: "Online",
      },
      notifs: user.settings?.notifs,
      privacy: user.settings?.privacy,
      theme: user.settings?.theme || "light",
      fontSize: user.settings?.fontSize || 15,
      blockedUsers: formattedBlocked,
    });
  } catch (error) {
    console.error("Get Settings Error:", error.message);
    res.status(500).json({
      message: "Settings load karne me error aaya.",
    });
  }
};

// @desc    Update settings in DB
// @route   PUT /api/settings
export const updateSettings = async (req, res) => {
  try {
    const { notifs, privacy, theme, fontSize } = req.body;

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User nahi mila." });
    }

    user.settings = user.settings || {};

    if (notifs && typeof notifs === "object") {
      user.settings.notifs = {
        ...(user.settings.notifs?.toObject
          ? user.settings.notifs.toObject()
          : user.settings.notifs),
        ...notifs,
      };
    }

    if (privacy && typeof privacy === "object") {
      user.settings.privacy = {
        ...(user.settings.privacy?.toObject
          ? user.settings.privacy.toObject()
          : user.settings.privacy),
        ...privacy,
      };
    }

    if (theme === "light" || theme === "dark") {
      user.settings.theme = theme;
    }

    if (
      typeof fontSize === "number" &&
      fontSize >= 12 &&
      fontSize <= 22
    ) {
      user.settings.fontSize = fontSize;
    }

    await user.save();

    res.json({
      message: "Settings saved",
      settings: user.settings,
    });
  } catch (error) {
    console.error("Update Settings Error:", error.message);
    res.status(500).json({
      message: "Settings save karne me error aaya.",
    });
  }
};

// @desc    Get blocked users list
// @route   GET /api/settings/blocked
export const getBlockedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("blockedUsers")
      .populate("blockedUsers.user", "name username avatar");

    if (!user) {
      return res.status(404).json({ message: "User nahi mila." });
    }

    const list = (user.blockedUsers || [])
      .filter((entry) => entry.user)
      .map((entry) => ({
        id: entry.user._id,
        name: entry.user.name,
        username: entry.user.username.startsWith("@")
          ? entry.user.username
          : `@${entry.user.username}`,
        avatar: entry.user.avatar,
        blockedAt: entry.blockedAt
          ? new Date(entry.blockedAt).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "",
      }));

    res.json(list);
  } catch (error) {
    console.error("Get Blocked Users Error:", error.message);
    res.status(500).json({
      message: "Blocked users fetch karne me error aaya.",
    });
  }
};

// @desc    Block a user
// @route   POST /api/settings/blocked/:targetUserId
export const blockUser = async (req, res) => {
  try {
    const { targetUserId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    if (String(targetUserId) === String(req.user.id)) {
      return res.status(400).json({
        message: "Khud ko block nahi kar sakte.",
      });
    }

    const targetExists = await User.exists({ _id: targetUserId });

    if (!targetExists) {
      return res.status(404).json({
        message: "Target user nahi mila.",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User nahi mila." });
    }

    const alreadyBlocked = (user.blockedUsers || []).some(
      (entry) => String(entry.user) === String(targetUserId)
    );

    if (!alreadyBlocked) {
      user.blockedUsers.push({
        user: targetUserId,
        blockedAt: new Date(),
      });

      await user.save();
    }

    res.json({
      message: "User blocked successfully.",
    });
  } catch (error) {
    console.error("Block User Error:", error.message);
    res.status(500).json({
      message: "Block karne me error aaya.",
    });
  }
};

// @desc    Unblock a user
// @route   DELETE /api/settings/blocked/:targetUserId
export const unblockUser = async (req, res) => {
  try {
    const { targetUserId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    await User.updateOne(
      { _id: req.user.id },
      { $pull: { blockedUsers: { user: targetUserId } } }
    );

    res.json({
      message: "User unblocked successfully.",
    });
  } catch (error) {
    console.error("Unblock User Error:", error.message);
    res.status(500).json({
      message: "Unblock karne me error aaya.",
    });
  }
};
