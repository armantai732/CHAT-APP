
import express from "express";

import { protect } from "../middleware/authMiddleware.js";

import {
  getSettings,
  updateSettings,
  getBlockedUsers,
  blockUser,
  unblockUser,
} from "../controllers/settingsController.js";

const router = express.Router();

// Authentication middleware
router.use(protect);

router.get("/", getSettings);

router.put("/", updateSettings);

router.get("/blocked", getBlockedUsers);

router.post("/blocked/:targetUserId", blockUser);

router.delete("/blocked/:targetUserId", unblockUser);

export default router;
