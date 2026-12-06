
import express from "express";

import {
  searchUsersByUsername,
  getUserById,
  updateUserProfile,
} from "../controllers/userController.js";

const router = express.Router();

router.get("/search", searchUsersByUsername);

router.get("/:id", getUserById);

router.put("/:id", updateUserProfile);

export default router;
