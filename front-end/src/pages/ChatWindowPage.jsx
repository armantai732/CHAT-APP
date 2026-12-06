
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
  MoreVertical,
  Ban,
  ShieldCheck,
} from 'lucide-react';

import ChatLayout from '../components/ChatLayout';
import { API_URL, apiRequest, uploadFile } from '../api';
import { socket } from '../socket';

// Backend origin
const BACKEND_ORIGIN = API_URL.replace(/\/api\/?$/, '').replace(/\/+$/, '');

// Normalize image/file URL
function normalizeFileUrl(url) {
  if (!url || typeof url !== 'string') return '';

  const cleanUrl = url.trim();

  if (
    cleanUrl.startsWith('http://') ||
    cleanUrl.startsWith('https://') ||
    cleanUrl.startsWith('blob:')
  ) {
    return cleanUrl;
  }

  if (cleanUrl.startsWith('//')) {
    return `${window.location.protocol}${cleanUrl}`;
  }

  if (cleanUrl.startsWith('/')) {
    return `${BACKEND_ORIGIN}${cleanUrl}`;
  }

  if (cleanUrl.startsWith('uploads/')) {
    return `${BACKEND_ORIGIN}/${cleanUrl}`;
  }

  return `${BACKEND_ORIGIN}/${cleanUrl}`;
}

// Identify attachment type
function getFileType(type, fileName = '', fileUrl = '') {
  const value = String(type || '').toLowerCase();

  if (value === 'image' || value.startsWith('image/')) {
    return 'image';
  }

  if (value === 'video' || value.startsWith('video/')) {
    return 'video';
  }

  if (value === 'file' || value === 'document') {
    return 'file';
  }

  const extension = `${fileName} ${fileUrl}`.toLowerCase();

  if (/\.(jpg|jpeg|png|gif|webp|bmp|svg)(\?|$|\s)/i.test(extension)) {
    return 'image';
  }

  if (/\.(mp4|webm|mov|m4v|ogg)(\?|$|\s)/i.test(extension)) {
    return 'video';
  }

  return fileUrl ? 'file' : '';
}

// Normalize uploaded response
function normalizeUploadedFile(data, selectedFile) {
  const fileUrl = normalizeFileUrl(
    data?.fileUrl ||
    data?.url ||
    data?.path ||
    data?.file?.url ||
    ''
  );

  const fileType = getFileType(
    data?.fileType ||
    data?.type ||
    selectedFile?.type,
    data?.fileName || data?.filename || selectedFile?.name,
    fileUrl
  );

  return {
    fileUrl,
    fileType,
    fileName:
      data?.fileName ||
      data?.filename ||
      selectedFile?.name ||
      '',
    fileSize:
      data?.fileSize ||
      (selectedFile
        ? `${(selectedFile.size / 1024).toFixed(2)} KB`
        : ''),
  };
}

// URLs ko clickable links mein convert karta hai
function renderTextWithLinks(text, isMine) {
  if (!text) return null;

  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
  const parts = text.split(urlRegex);

  return parts.map((part, i) => {
    if (part.match(urlRegex)) {
      const href = part.startsWith('http')
        ? part
        : `https://${part}`;

      return (
        <a
          key={i}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 underline break-all font-medium ${
            isMine
              ? 'text-blue-100 hover:text-white'
              : 'text-blue-600 hover:text-blue-700'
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

  const currentUser = JSON.parse(
    sessionStorage.getItem('chatpro_user') || 'null'
  );

  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [typingInfo, setTypingInfo] = useState(null);

  // File upload states
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Chat menu states
  const [showChatMenu, setShowChatMenu] = useState(false);

  // Block states
  const [isBlocked, setIsBlocked] = useState(false);
  const [isBlockedByOther, setIsBlockedByOther] = useState(false);
  const [checkingBlock, setCheckingBlock] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);

  const typingTimeoutRef = useRef(null);
  const bottomRef = useRef(null);
  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const docInputRef = useRef(null);

  const cannotSendMessage = isBlocked || isBlockedByOther;

  // Authenticated API request for block operations
  const blockApiRequest = async (url, method = 'GET') => {
    const token = sessionStorage.getItem('chatpro_token');

    if (!token) {
      throw new Error(
        'Login session expire ho gaya. Dobara login karein.'
      );
    }

    const response = await fetch(
      `${API_URL.replace(/\/+$/, '')}${url}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Request failed.');
    }

    return data;
  };

  // Initial chats and messages
  useEffect(() => {
    if (!currentUser?._id) {
      navigate('/login');
      return;
    }

    let cancelled = false;

    const fetchInitialData = async () => {
      try {
        const [userChats, chatMsgs] = await Promise.all([
          apiRequest(`/chats/${currentUser._id}`),
          apiRequest(`/messages/${chatId}`),
        ]);

        if (!cancelled) {
          setChats(userChats);

          // Existing messages ke file URLs normalize karo
          const normalizedMessages = chatMsgs.map((msg) => ({
            ...msg,
            fileUrl: normalizeFileUrl(
              msg.fileUrl || msg.url || ''
            ),
            fileType: getFileType(
              msg.fileType,
              msg.fileName,
              msg.fileUrl || msg.url
            ),
          }));

          setMessages(normalizedMessages);
        }
      } catch (err) {
        console.error('Chat loading error:', err);
      }
    };

    fetchInitialData();

    socket.emit('join_chat', chatId);

    const handleTyping = ({
      chatId: incomingChatId,
      senderId,
      senderName,
      senderUsername,
    }) => {
      if (
        String(incomingChatId) === String(chatId) &&
        String(senderId) !== String(currentUser._id)
      ) {
        setTypingInfo(senderName || `@${senderUsername}`);
      }
    };

    const handleStopTyping = ({
      chatId: incomingChatId,
      senderId,
    }) => {
      if (
        String(incomingChatId) === String(chatId) &&
        String(senderId) !== String(currentUser._id)
      ) {
        setTypingInfo(null);
      }
    };

    const handleReceiveMessage = (msg) => {
      if (String(msg.chatId) === String(chatId)) {
        const normalizedMessage = {
          ...msg,
          fileUrl: normalizeFileUrl(
            msg.fileUrl || msg.url || ''
          ),
          fileType: getFileType(
            msg.fileType,
            msg.fileName,
            msg.fileUrl || msg.url
          ),
        };

        console.log('RECEIVED MESSAGE:', normalizedMessage);

        setMessages((prev) => {
          const exists = prev.some(
            (m) => m._id === normalizedMessage._id
          );

          return exists
            ? prev
            : [...prev, normalizedMessage];
        });
      }
    };

    const handleMessageBlocked = (data) => {
      alert(data?.message || 'Message cannot be sent.');
    };

    socket.on('user_typing', handleTyping);
    socket.on('user_stop_typing', handleStopTyping);
    socket.on('receive_message', handleReceiveMessage);
    socket.on('message_blocked', handleMessageBlocked);

    return () => {
      cancelled = true;

      socket.off('user_typing', handleTyping);
      socket.off('user_stop_typing', handleStopTyping);
      socket.off('receive_message', handleReceiveMessage);
      socket.off('message_blocked', handleMessageBlocked);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [chatId, currentUser?._id, navigate]);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [messages, typingInfo]);

  const activeChat = chats.find(
    (c) => String(c._id) === String(chatId)
  );

  const otherUser = activeChat?.participants?.find(
    (p) => String(p._id) !== String(currentUser?._id)
  );

  // Check both users' block status
  useEffect(() => {
    if (!otherUser?._id) return;

    let cancelled = false;

    const checkBlockStatus = async () => {
      try {
        setCheckingBlock(true);

        const result = await blockApiRequest(
          `/users/${otherUser._id}/block-status`
        );

        if (!cancelled) {
          setIsBlocked(Boolean(result.isBlocked));
          setIsBlockedByOther(Boolean(result.isBlockedByOther));
        }
      } catch (error) {
        console.error('Block status error:', error.message);
      } finally {
        if (!cancelled) {
          setCheckingBlock(false);
        }
      }
    };

    checkBlockStatus();

    return () => {
      cancelled = true;
    };
  }, [otherUser?._id]);

  // Back button
  const handleBackClick = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  // Clear selected file
  const clearSelectedFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(null);
    setPreviewUrl('');
  };

  // Block user
  const handleBlockUser = async () => {
    if (!otherUser?._id || blocking) return;

    try {
      setBlocking(true);

      await blockApiRequest(
        `/users/${otherUser._id}/block`,
        'POST'
      );

      setIsBlocked(true);
      setShowBlockConfirm(false);
      setShowChatMenu(false);
      setTypingInfo(null);

      setInputText('');
      clearSelectedFile();

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      alert(`${otherUser.name || 'User'} has been blocked.`);
    } catch (error) {
      alert(error.message);
    } finally {
      setBlocking(false);
    }
  };

  // Unblock user
  const handleUnblockUser = async () => {
    if (!otherUser?._id || blocking) return;

    try {
      setBlocking(true);

      await blockApiRequest(
        `/users/${otherUser._id}/block`,
        'DELETE'
      );

      setIsBlocked(false);
      setShowChatMenu(false);

      alert(`${otherUser.name || 'User'} has been unblocked.`);
    } catch (error) {
      alert(error.message);
    } finally {
      setBlocking(false);
    }
  };

  // Input change
  const handleInputChange = (e) => {
    if (cannotSendMessage) return;

    const val = e.target.value;
    setInputText(val);

    socket.emit('typing', {
      chatId,
      senderId: currentUser._id,
      senderName: currentUser.name,
      senderUsername: currentUser.username,
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', {
        chatId,
        senderId: currentUser._id,
      });
    }, 1500);
  };

  // File select
  const handleFileSelect = (e) => {
    if (cannotSendMessage) return;

    const file = e.target.files?.[0];

    if (!file) return;

    setSelectedFile(file);
    setShowAttachMenu(false);

    if (
      file.type.startsWith('image/') ||
      file.type.startsWith('video/')
    ) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl('');
    }

    e.target.value = '';
  };

  // Send message
  const handleSend = async (e) => {
    e.preventDefault();

    if (cannotSendMessage) return;

    if (
      (!inputText.trim() && !selectedFile) ||
      !currentUser?._id ||
      uploading
    ) {
      return;
    }

    try {
      let uploadedData = {
        fileUrl: '',
        fileType: '',
        fileName: '',
        fileSize: '',
      };

      if (selectedFile) {
        setUploading(true);

        const uploadResponse = await uploadFile(selectedFile);

        console.log('UPLOAD RESPONSE:', uploadResponse);

        uploadedData = normalizeUploadedFile(
          uploadResponse,
          selectedFile
        );

        if (!uploadedData.fileUrl) {
          throw new Error(
            'Upload successful, but image URL was not returned by backend.'
          );
        }

        console.log('NORMALIZED UPLOAD DATA:', uploadedData);
      }

      const payload = {
        chatId,
        senderId: currentUser._id,
        senderName: currentUser.name,
        senderUsername: currentUser.username,
        text: inputText.trim(),
        ...uploadedData,
        time: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      console.log('SENDING MESSAGE:', payload);

      socket.emit('send_message', payload);

      socket.emit('stop_typing', {
        chatId,
        senderId: currentUser._id,
      });

      setInputText('');
      clearSelectedFile();
    } catch (err) {
      console.error('Message send error:', err);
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
            <p className="font-bold text-sm">
              {currentUser?.name}
            </p>

            <p className="text-xs text-emerald-500">
              @{currentUser?.username} • Online
            </p>
          </div>

          <div className="space-y-2 overflow-y-auto">
            {chats.map((c) => {
              const peer = c.participants?.find(
                (p) => String(p._id) !== String(currentUser?._id)
              );

              return (
                <div
                  key={c._id}
                  onClick={() => navigate(`/chat/${c._id}`)}
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer ${
                    String(c._id) === String(chatId)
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
                    <p className="font-semibold text-sm truncate">
                      {peer?.name}
                    </p>

                    <p className="text-xs text-slate-500 truncate">
                      @{peer?.username}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Chat Area */}
        <div className="flex-1 flex flex-col bg-[#eef3fb] dark:bg-slate-950 relative">

          {/* Header */}
          <div className="bg-white dark:bg-slate-900 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3 relative">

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

            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-sm truncate">
                {otherUser?.name || 'Chat'}
              </h2>

              {isBlockedByOther ? (
                <p className="text-xs text-red-500 font-medium">
                  This user has blocked you
                </p>
              ) : isBlocked ? (
                <p className="text-xs text-red-500 font-medium">
                  You have blocked this user
                </p>
              ) : typingInfo ? (
                <p className="text-xs text-blue-600 font-semibold animate-pulse">
                  {typingInfo} is typing...
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  {otherUser?.username
                    ? `@${otherUser.username}`
                    : 'Online'}
                </p>
              )}
            </div>

            {/* Three Dot Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowChatMenu((prev) => !prev)}
                title="Chat options"
                className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {showChatMenu && (
                <>
                  <button
                    type="button"
                    aria-label="Close menu"
                    className="fixed inset-0 z-30 cursor-default"
                    onClick={() => setShowChatMenu(false)}
                  />

                  <div className="absolute right-0 top-12 z-40 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-1.5">

                    {isBlocked ? (
                      <button
                        type="button"
                        disabled={blocking}
                        onClick={handleUnblockUser}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg disabled:opacity-50"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Unblock User
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!otherUser?._id || checkingBlock || blocking}
                        onClick={() => {
                          setShowChatMenu(false);
                          setShowBlockConfirm(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg disabled:opacity-50"
                      >
                        <Ban className="w-4 h-4" />
                        Block User
                      </button>
                    )}

                  </div>
                </>
              )}
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-5 overflow-y-auto space-y-3">

            {messages.map((msg, idx) => {
              const isMine =
                String(msg.senderId?._id || msg.senderId) ===
                String(currentUser?._id);

              const messageFileUrl = normalizeFileUrl(
                msg.fileUrl || msg.url || ''
              );

              const messageFileType = getFileType(
                msg.fileType,
                msg.fileName,
                messageFileUrl
              );

              return (
                <div
                  key={msg._id || idx}
                  className={`flex flex-col ${
                    isMine ? 'items-end' : 'items-start'
                  }`}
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
                    {messageFileType === 'image' && messageFileUrl && (
                      <a
                        href={messageFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <img
                          src={messageFileUrl}
                          alt={msg.fileName || 'Photo'}
                          loading="lazy"
                          onLoad={() => {
                            console.log('IMAGE LOADED:', messageFileUrl);
                          }}
                          onError={(e) => {
                            console.error(
                              'IMAGE LOAD FAILED:',
                              messageFileUrl
                            );

                            e.currentTarget.style.display = 'none';
                          }}
                          className="rounded-xl max-h-64 w-full object-cover cursor-pointer"
                        />
                      </a>
                    )}

                    {/* Video Attachment */}
                    {messageFileType === 'video' && messageFileUrl && (
                      <video
                        src={messageFileUrl}
                        controls
                        className="rounded-xl max-h-64 w-full bg-black"
                      />
                    )}

                    {/* Document Attachment */}
                    {messageFileType === 'file' && messageFileUrl && (
                      <a
                        href={messageFileUrl}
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

                    {/* Message Text */}
                    {msg.text && (
                      <p
                        style={{
                          fontSize: 'var(--chat-font-size, 15px)',
                        }}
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

                      {isMine && (
                        <CheckCheck className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            <div ref={bottomRef} />
          </div>

          {/* Live Typing Banner */}
          {typingInfo && !cannotSendMessage && (
            <div className="px-5 py-1 text-xs text-blue-600 font-semibold bg-[#eef3fb] dark:bg-slate-950">
              {typingInfo} is typing...
            </div>
          )}

          {/* Blocked Notice */}
          {cannotSendMessage && (
            <div className="mx-4 mb-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/40 text-center">

              <div className="flex items-center justify-center gap-2 text-red-600 dark:text-red-400">
                <Ban className="w-4 h-4" />

                <p className="text-sm font-semibold">
                  {isBlockedByOther
                    ? 'This user has blocked you'
                    : 'You have blocked this user'}
                </p>
              </div>

              <p className="text-xs text-red-500 mt-1">
                {isBlockedByOther
                  ? 'You cannot send messages because this user has blocked you.'
                  : 'Unblock this user from the three-dot menu to send messages.'}
              </p>
            </div>
          )}

          {/* Selected Attachment Preview */}
          {selectedFile && !cannotSendMessage && (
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
                  <p className="text-xs font-semibold truncate">
                    {selectedFile.name}
                  </p>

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

          {/* Attachment Menu */}
          {showAttachMenu && !cannotSendMessage && (
            <div className="absolute bottom-20 left-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 w-48 space-y-1 z-30">

              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <ImageIcon className="w-4 h-4 text-blue-600" />
                Photo
              </button>

              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <VideoIcon className="w-4 h-4 text-purple-600" />
                Video
              </button>

              <button
                type="button"
                onClick={() => docInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <FileText className="w-4 h-4 text-emerald-600" />
                Document / File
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

          {/* Message Input */}
          <form
            onSubmit={handleSend}
            className="bg-white dark:bg-slate-900 p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3"
          >
            <button
              type="button"
              disabled={cannotSendMessage}
              onClick={() => setShowAttachMenu((prev) => !prev)}
              title="Attach Photo, Video or File"
              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-full transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <input
              type="text"
              placeholder={
                cannotSendMessage
                  ? isBlockedByOther
                    ? 'This user has blocked you'
                    : 'Unblock this user to send messages'
                  : 'Type a message or paste a link...'
              }
              value={inputText}
              onChange={handleInputChange}
              disabled={cannotSendMessage}
              className="flex-1 bg-slate-100 dark:bg-slate-800 px-4 py-2.5 rounded-full text-sm focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />

            <button
              type="submit"
              disabled={uploading || cannotSendMessage}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white p-2.5 rounded-full shadow-md transition"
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

      {/* Block Confirmation Dialog */}
      {showBlockConfirm && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">

          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6">

            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
              <Ban className="w-6 h-6 text-red-600" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Block {otherUser?.name || 'this user'}?
            </h3>

            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              You will not be able to send messages to this user while they are blocked.
            </p>

            <div className="flex gap-3 mt-6">

              <button
                type="button"
                disabled={blocking}
                onClick={() => setShowBlockConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={blocking}
                onClick={handleBlockUser}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {blocking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Blocking...
                  </>
                ) : (
                  'Block User'
                )}
              </button>

            </div>
          </div>
        </div>
      )}
    </ChatLayout>
  );
}
