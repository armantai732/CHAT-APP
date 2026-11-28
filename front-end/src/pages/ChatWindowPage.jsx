import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Send,
  CheckCheck,
  ArrowLeft,
  Paperclip,
  Image as ImageIcon,
  Video as VideoIcon,
  FileText,
  X,
  Download,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import ChatLayout from '../components/ChatLayout';
import { apiRequest, uploadFile } from '../api';
import { socket } from '../socket';

// Text ke andar URLs ko clickable link me convert karne wala helper
function renderTextWithLinks(text, isMine) {
  if (!text) return null;
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
  const parts = text.split(urlRegex);

  return parts.map((part, i) => {
    if (part.match(urlRegex)) {
      const href = part.startsWith('http') ? part : `https://${part}`;
      return (
        <a
          key={i}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 underline break-all font-medium ${
            isMine ? 'text-blue-100 hover:text-white' : 'text-blue-600 hover:text-blue-700'
          }`}
        >
          {part}
          <ExternalLink className="w-3 h-3 inline shrink-0" />
        </a>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function ChatWindowPage() {
  const { id: chatId } = useParams();
  const navigate = useNavigate();
  const currentUser = JSON.parse(sessionStorage.getItem('chatpro_user') || 'null');

  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [typingInfo, setTypingInfo] = useState(null);

  // File / Photo / Video upload states
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [uploading, setUploading] = useState(false);

  const typingTimeoutRef = useRef(null);
  const bottomRef = useRef(null);
  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const docInputRef = useRef(null);

  useEffect(() => {
    if (!currentUser?._id) {
      navigate('/login');
      return;
    }

    const fetchInitialData = async () => {
      try {
        const [userChats, chatMsgs] = await Promise.all([
          apiRequest(`/chats/${currentUser._id}`),
          apiRequest(`/messages/${chatId}`),
        ]);
        setChats(userChats);
        setMessages(chatMsgs);
      } catch (err) {
        console.error(err);
      }
    };

    fetchInitialData();
    socket.emit('join_chat', chatId);

    const handleTyping = ({ chatId: incomingChatId, senderId, senderName, senderUsername }) => {
      if (incomingChatId === chatId && senderId !== currentUser._id) {
        setTypingInfo(senderName || `@${senderUsername}`);
      }
    };

    const handleStopTyping = ({ chatId: incomingChatId, senderId }) => {
      if (incomingChatId === chatId && senderId !== currentUser._id) {
        setTypingInfo(null);
      }
    };

    const handleReceiveMessage = (msg) => {
      if (String(msg.chatId) === String(chatId)) {
        setMessages((prev) => {
          const exists = prev.some((m) => m._id === msg._id);
          return exists ? prev : [...prev, msg];
        });
      }
    };

    socket.on('user_typing', handleTyping);
    socket.on('user_stop_typing', handleStopTyping);
    socket.on('receive_message', handleReceiveMessage);

    return () => {
      socket.off('user_typing', handleTyping);
      socket.off('user_stop_typing', handleStopTyping);
      socket.off('receive_message', handleReceiveMessage);
    };
  }, [chatId, currentUser?._id, navigate]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingInfo]);

  const activeChat = chats.find((c) => c._id === chatId);
  const otherUser = activeChat?.participants?.find((p) => p._id !== currentUser?._id);

  const handleBackClick = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputText(val);

    socket.emit('typing', {
      chatId,
      senderId: currentUser._id,
      senderName: currentUser.name,
      senderUsername: currentUser.username,
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { chatId, senderId: currentUser._id });
    }, 1500);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setShowAttachMenu(false);

    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl('');
    }
    e.target.value = '';
  };

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!inputText.trim() && !selectedFile) || !currentUser?._id || uploading) return;

    try {
      let uploadedData = {
        fileUrl: '',
        fileType: '',
        fileName: '',
        fileSize: '',
      };

      if (selectedFile) {
        setUploading(true);
        uploadedData = await uploadFile(selectedFile);
      }

      const payload = {
        chatId,
        senderId: currentUser._id,
        senderName: currentUser.name,
        senderUsername: currentUser.username,
        text: inputText.trim(),
        ...uploadedData,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      socket.emit('send_message', payload);
      socket.emit('stop_typing', { chatId, senderId: currentUser._id });

      setInputText('');
      clearSelectedFile();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <ChatLayout>
      <div className="flex h-full">
        {/* Left Chat List */}
        <div className="hidden md:flex flex-col w-80 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4">
          <div className="pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
            <p className="font-bold text-sm">{currentUser?.name}</p>
            <p className="text-xs text-emerald-500">@{currentUser?.username} • Online</p>
          </div>

          <div className="space-y-2 overflow-y-auto">
            {chats.map((c) => {
              const peer = c.participants?.find((p) => p._id !== currentUser?._id);
              return (
                <div
                  key={c._id}
                  onClick={() => navigate(`/chat/${c._id}`)}
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer ${
                    c._id === chatId
                      ? 'bg-blue-50 dark:bg-blue-900/20'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <img
                    src={peer?.avatar}
                    alt={peer?.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{peer?.name}</p>
                    <p className="text-xs text-slate-500 truncate">@{peer?.username}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Chat Area */}
        <div className="flex-1 flex flex-col bg-[#eef3fb] dark:bg-slate-950 relative">
          {/* Header */}
          <div className="bg-white dark:bg-slate-900 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackClick}
              title="Back"
              className="p-1.5 -ml-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            {otherUser?.avatar && (
              <img
                src={otherUser.avatar}
                alt={otherUser.name}
                className="w-10 h-10 rounded-full object-cover"
              />
            )}
            <div>
              <h2 className="font-bold text-sm">{otherUser?.name || 'Chat'}</h2>
              {typingInfo ? (
                <p className="text-xs text-blue-600 font-semibold animate-pulse">
                  {typingInfo} is typing...
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  {otherUser?.username ? `@${otherUser.username}` : 'Online'}
                </p>
              )}
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-5 overflow-y-auto space-y-3">
            {messages.map((msg, idx) => {
              const isMine = String(msg.senderId) === String(currentUser?._id);
              return (
                <div
                  key={msg._id || idx}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  {!isMine && (
                    <span className="text-[11px] font-semibold text-blue-600 mb-1 ml-1">
                      @{msg.senderUsername || msg.senderName}
                    </span>
                  )}

                  <div
                    className={`max-w-xs md:max-w-md px-3.5 py-2.5 rounded-2xl shadow-sm space-y-2 ${
                      isMine
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none'
                    }`}
                  >
                    {/* Image Attachment */}
                    {msg.fileType === 'image' && msg.fileUrl && (
                      <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer">
                        <img
                          src={msg.fileUrl}
                          alt={msg.fileName || 'Photo'}
                          className="rounded-xl max-h-64 w-full object-cover cursor-pointer"
                        />
                      </a>
                    )}

                    {/* Video Attachment */}
                    {msg.fileType === 'video' && msg.fileUrl && (
                      <video
                        src={msg.fileUrl}
                        controls
                        className="rounded-xl max-h-64 w-full bg-black"
                      />
                    )}

                    {/* Document / Any Other File Attachment */}
                    {msg.fileType === 'file' && msg.fileUrl && (
                      <a
                        href={msg.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={msg.fileName}
                        className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border ${
                          isMine
                            ? 'bg-blue-700/60 border-blue-400/40 text-white'
                            : 'bg-slate-100 dark:bg-slate-700/70 border-slate-200 dark:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-6 h-6 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">
                              {msg.fileName || 'Attachment'}
                            </p>
                            {msg.fileSize && (
                              <p
                                className={`text-[10px] ${
                                  isMine ? 'text-blue-200' : 'text-slate-400'
                                }`}
                              >
                                {msg.fileSize}
                              </p>
                            )}
                          </div>
                        </div>
                        <Download className="w-4 h-4 shrink-0" />
                      </a>
                    )}

                    {/* Text & Clickable Links (uses --chat-font-size from SettingsPage) */}
                    {msg.text && (
                      <p
                        style={{ fontSize: 'var(--chat-font-size, 15px)' }}
                        className="whitespace-pre-wrap break-words leading-snug"
                      >
                        {renderTextWithLinks(msg.text, isMine)}
                      </p>
                    )}

                    <div
                      className={`flex items-center justify-end gap-1 text-[10px] ${
                        isMine ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      <span>{msg.time}</span>
                      {isMine && <CheckCheck className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Live Typing Banner */}
          {typingInfo && (
            <div className="px-5 py-1 text-xs text-blue-600 font-semibold bg-[#eef3fb] dark:bg-slate-950">
              {typingInfo} is typing...
            </div>
          )}

          {/* Selected Attachment Preview Bar */}
          {selectedFile && (
            <div className="bg-white dark:bg-slate-900 px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {selectedFile.type.startsWith('image/') && previewUrl && (
                  <img
                    src={previewUrl}
                    alt="preview"
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                )}
                {selectedFile.type.startsWith('video/') && previewUrl && (
                  <video
                    src={previewUrl}
                    className="w-14 h-12 rounded-lg object-cover bg-black"
                  />
                )}
                {!selectedFile.type.startsWith('image/') &&
                  !selectedFile.type.startsWith('video/') && (
                    <div className="w-11 h-11 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                  )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{selectedFile.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Ready to send
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={clearSelectedFile}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Attachment Popover Menu */}
          {showAttachMenu && (
            <div className="absolute bottom-20 left-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 w-48 space-y-1 z-30">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <ImageIcon className="w-4 h-4 text-blue-600" /> Photo
              </button>
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <VideoIcon className="w-4 h-4 text-purple-600" /> Video
              </button>
              <button
                type="button"
                onClick={() => docInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <FileText className="w-4 h-4 text-emerald-600" /> Document / File
              </button>
            </div>
          )}

          {/* Hidden File Inputs */}
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            ref={docInputRef}
            type="file"
            accept="*/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Message Input Bar */}
          <form
            onSubmit={handleSend}
            className="bg-white dark:bg-slate-900 p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3"
          >
            <button
              type="button"
              onClick={() => setShowAttachMenu((prev) => !prev)}
              title="Attach Photo, Video or File"
              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-full transition"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <input
              type="text"
              placeholder="Type a message or paste a link..."
              value={inputText}
              onChange={handleInputChange}
              className="flex-1 bg-slate-100 dark:bg-slate-800 px-4 py-2.5 rounded-full text-sm focus:outline-none"
            />

            <button
              type="submit"
              disabled={uploading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white p-2.5 rounded-full shadow-md transition"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
        </div>
      </div>
    </ChatLayout>
  );
}