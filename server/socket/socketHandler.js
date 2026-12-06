
import Chat from "../models/Chat.js";
import Message from "../models/Message.js";

const initSocket = (io) => {
  io.on("connection", (socket) => {

    // Join Chat Room
    socket.on("join_chat", (chatId) => {
      socket.join(chatId);
    });

    // Typing Event
    socket.on(
      "typing",
      ({ chatId, senderId, senderName, senderUsername }) => {
        socket.to(chatId).emit("user_typing", {
          chatId,
          senderId,
          senderName,
          senderUsername,
        });
      }
    );

    // Stop Typing Event
    socket.on("stop_typing", ({ chatId, senderId }) => {
      socket.to(chatId).emit("user_stop_typing", {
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
        } = data;

        if (!text && !fileUrl) return;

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

        // Send Message to Chat Room
        io.to(chatId).emit("receive_message", savedMsg);

        // Update Chat List
        io.emit("chat_list_updated", {
          chatId,
          lastMessage: previewText,
          lastMessageTime: time,
        });

      } catch (error) {
        console.error("Socket send_message error:", error.message);
      }
    });

    // Disconnect Event
    socket.on("disconnect", () => {
      // User disconnected
    });

  });
};

export default initSocket;