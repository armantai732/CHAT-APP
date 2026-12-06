
import express from "express";

import {
  searchUsersByUsername,
  getUserById,
  updateUserProfile,
  getBlockStatus,
  blockUser,
  unblockUser,
} from "../controllers/userController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/search", searchUsersByUsername);

router.get("/:id/block-status", protect, getBlockStatus);
router.post("/:id/block", protect, blockUser);
router.delete("/:id/block", protect, unblockUser);

router.get("/:id", getUserById);
router.put("/:id", protect, updateUserProfile);

export default router;
