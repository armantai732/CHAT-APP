
import mongoose from "mongoose";

import Chat from "../models/Chat.js";
import Message from "../models/Message.js";
import User from "../models/User.js";

const initSocket = (io) => {
  io.on("connection", (socket) => {

    // Join Chat Room
    socket.on("join_chat", async (chatId) => {
      try {
        if (!mongoose.Types.ObjectId.isValid(chatId)) {
          return;
        }

        const chat = await Chat.findById(chatId).select("participants");

        if (!chat) {
          return;
        }

        socket.join(String(chatId));

      } catch (error) {
        console.error("Join Chat Error:", error.message);
      }
    });

    // Typing Event
    socket.on(
      "typing",
      ({ chatId, senderId, senderName, senderUsername }) => {
        if (!chatId || !senderId) return;

        socket.to(String(chatId)).emit("user_typing", {
          chatId,
          senderId,
          senderName,
          senderUsername,
        });
      }
    );

    // Stop Typing Event
    socket.on("stop_typing", ({ chatId, senderId }) => {
      if (!chatId || !senderId) return;

      socket.to(String(chatId)).emit("user_stop_typing", {
        chatId,
        senderId,
      });
    });

    // Send Message Event
    socket.on("send_message", async (data) => {
      try {
        const {
          chatId,
          senderId,
          senderName,
          senderUsername,
          text = "",
          fileUrl = "",
          fileType = "",
          fileName = "",
          fileSize = "",
          time,
        } = data || {};

        // Validate required fields
        if (!chatId || !senderId) {
          socket.emit("message_blocked", {
            message: "Invalid message request.",
          });
          return;
        }

        if (
          !mongoose.Types.ObjectId.isValid(chatId) ||
          !mongoose.Types.ObjectId.isValid(senderId)
        ) {
          socket.emit("message_blocked", {
            message: "Invalid chat or sender ID.",
          });
          return;
        }

        if (!text.trim() && !fileUrl) {
          return;
        }

        // Find chat and participants
        const chat = await Chat.findById(chatId).select("participants");

        if (!chat) {
          socket.emit("message_blocked", {
            message: "Chat not found.",
          });
          return;
        }

        // Verify sender is a chat participant
        const isParticipant = chat.participants.some(
          (participant) =>
            String(participant) === String(senderId)
        );

        if (!isParticipant) {
          socket.emit("message_blocked", {
            message: "You are not a participant in this chat.",
          });
          return;
        }

        // Find recipient
        const recipient = chat.participants.find(
          (participant) =>
            String(participant) !== String(senderId)
        );

        if (!recipient) {
          socket.emit("message_blocked", {
            message: "Recipient not found.",
          });
          return;
        }

        const recipientId = String(recipient);

        // Get both users' block lists
        const [senderUser, recipientUser] = await Promise.all([
          User.findById(senderId).select("blockedUsers"),
          User.findById(recipientId).select("blockedUsers"),
        ]);

        if (!senderUser || !recipientUser) {
          socket.emit("message_blocked", {
            message: "User not found.",
          });
          return;
        }

        // Check if sender blocked recipient
        const senderBlockedRecipient =
          senderUser.blockedUsers.some(
            (item) =>
              String(item.user) === recipientId
          );

        // Check if recipient blocked sender
        const recipientBlockedSender =
          recipientUser.blockedUsers.some(
            (item) =>
              String(item.user) === String(senderId)
          );

        // Stop message if either user blocked the other
        if (
          senderBlockedRecipient ||
          recipientBlockedSender
        ) {
          socket.emit("message_blocked", {
            message: recipientBlockedSender
              ? "This user has blocked you. You cannot send messages."
              : "You have blocked this user. Unblock them to send messages.",
          });

          return;
        }

        // Save message only after block validation
        const savedMsg = await Message.create({
          chatId,
          senderId,
          senderName,
          senderUsername,
          text,
          fileUrl,
          fileType,
          fileName,
          fileSize,
          time,
        });

        // Update chat preview
        let previewText = text;

        if (!previewText && fileType === "image") {
          previewText = "📷 Photo";
        } else if (!previewText && fileType === "video") {
          previewText = "🎥 Video";
        } else if (!previewText && fileType === "file") {
          previewText = `📎 ${fileName || "File"}`;
        }

        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: previewText,
          lastMessageTime: time,
        });

        // Send message only to chat participants
        io.to(String(chatId)).emit(
          "receive_message",
          savedMsg
        );

        // Update Chat List
        io.emit("chat_list_updated", {
          chatId,
          lastMessage: previewText,
          lastMessageTime: time,
        });

      } catch (error) {
        console.error(
          "Socket send_message error:",
          error
        );

        socket.emit("message_blocked", {
          message: "Unable to send message. Please try again.",
        });
      }
    });

    // Disconnect Event
    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);
    });

  });
};

export default initSocket;
