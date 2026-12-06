
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// @desc    Register new user
// @route   POST /api/auth/register
export const registerUser = async (req, res) => {
  try {
    const { username, name, email, password } = req.body;

    const cleanUsername = (username || "")
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");

    const cleanEmail = (email || "").toLowerCase().trim();

    if (!cleanUsername || !name || !cleanEmail || !password) {
      return res.status(400).json({
        message: "Sabhi fields bharna zaroori hai.",
      });
    }

    const existingUser = await User.findOne({
      $or: [{ username: cleanUsername }, { email: cleanEmail }],
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Username ya Email pehle se register hai.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      username: cleanUsername,
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        username: user.username,
        name: user.name,
        email: user.email,
        about: user.about,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("Register Error:", error.message);

    res.status(500).json({
      message: "Register karte waqt server error aaya.",
    });
  }
};

// @desc    Login existing user
// @route   POST /api/auth/login
export const loginUser = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    const cleanId = (identifier || "").toLowerCase().trim();

    if (!cleanId || !password) {
      return res.status(400).json({
        message: "Email/Username aur Password daalein.",
      });
    }

    const user = await User.findOne({
      $or: [{ email: cleanId }, { username: cleanId }],
    });

    if (!user) {
      return res.status(404).json({
        message: "Account nahi mila. Pehle Sign Up karein.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Password galat hai.",
      });
    }

    res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        username: user.username,
        name: user.name,
        email: user.email,
        about: user.about,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("Login Error:", error.message);

    res.status(500).json({
      message: "Login karte waqt server error aaya.",
    });
  }
};

// @desc    Change logged-in user's password
// @route   POST /api/auth/change-password
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password aur new password dono zaroori hain.",
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        message: "New password kam se kam 6 characters ka hona chahiye.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "New password purane password se alag hona chahiye.",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User nahi mila.",
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Current password galat hai.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);

    await user.save();

    res.json({
      message: "Password successfully update ho gaya.",
    });
  } catch (error) {
    console.error("Change Password Error:", error.message);

    res.status(500).json({
      message: "Password change karte waqt server error aaya.",
    });
  }
};
