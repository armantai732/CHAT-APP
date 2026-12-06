
import express from "express";

import {
  createOrGetDirectChat,
  getUserChats,
} from "../controllers/chatController.js";

const router = express.Router();

router.post("/direct", createOrGetDirectChat);

router.get("/:userId", getUserChats);

export default router;
