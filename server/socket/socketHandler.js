const Chat = require('../models/Chat');
const Message = require('../models/Message');

const initSocket = (io) => {
  io.on('connection', (socket) => {
    

    socket.on('join_chat', (chatId) => {
      socket.join(chatId);
    });

    socket.on('typing', ({ chatId, senderId, senderName, senderUsername }) => {
      socket.to(chatId).emit('user_typing', {
        chatId,
        senderId,
        senderName,
        senderUsername,
      });
    });

    socket.on('stop_typing', ({ chatId, senderId }) => {
      socket.to(chatId).emit('user_stop_typing', { chatId, senderId });
    });

    socket.on('send_message', async (data) => {
      try {
        const {
          chatId,
          senderId,
          senderName,
          senderUsername,
          text = '',
          fileUrl = '',
          fileType = '',
          fileName = '',
          fileSize = '',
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
        if (!previewText && fileType === 'image') previewText = '📷 Photo';
        else if (!previewText && fileType === 'video') previewText = '🎥 Video';
        else if (!previewText && fileType === 'file') previewText = `📎 ${fileName || 'File'}`;

        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: previewText,
          lastMessageTime: time,
        });

        io.to(chatId).emit('receive_message', savedMsg);
        io.emit('chat_list_updated', {
          chatId,
          lastMessage: previewText,
          lastMessageTime: time,
        });
      } catch (error) {
        console.error('Socket send_message error:', error.message);
      }
    });

    socket.on('disconnect', () => {
      
    });
  });
};

module.exports = initSocket;
