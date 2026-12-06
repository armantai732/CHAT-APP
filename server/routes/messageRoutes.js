
import express from "express";

import {
  getChatMessages,
} from "../controllers/messageController.js";

const router = express.Router();

router.get("/:chatId", getChatMessages);

export default router;
