import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus, Send } from 'lucide-react';
import ChatLayout from '../components/ChatLayout';
import { apiRequest } from '../api';
import { socket } from '../socket';

export default function DashboardPage() {
  const navigate = useNavigate();
  const currentUser = JSON.parse(sessionStorage.getItem('chatpro_user') || 'null');

  const [chats, setChats] = useState([]);
  const [searchUsername, setSearchUsername] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!currentUser?._id) {
      navigate('/login');
      return;
    }

    const loadChats = async () => {
      try {
        const data = await apiRequest(`/chats/${currentUser._id}`);
        setChats(data);
      } catch (err) {
        console.error(err);
      }
    };
    loadChats();

    const handleChatUpdate = ({ chatId, lastMessage, lastMessageTime }) => {
      setChats((prev) =>
        prev.map((c) => (c._id === chatId ? { ...c, lastMessage, lastMessageTime } : c))
      );
    };

    socket.on('chat_list_updated', handleChatUpdate);
    return () => socket.off('chat_list_updated', handleChatUpdate);
  }, [currentUser?._id, navigate]);

  useEffect(() => {
    const q = searchUsername.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const users = await apiRequest(
          `/users/search?q=${encodeURIComponent(q)}&excludeId=${currentUser?._id || ''}`
        );
        setSearchResults(users);
      } catch (err) {
        console.error(err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchUsername, currentUser?._id]);

  const handleAddOrOpenChat = async (targetUser) => {
    try {
      const chat = await apiRequest('/chats/direct', 'POST', {
        userId: currentUser._id,
        targetUserId: targetUser._id,
      });
      navigate(`/chat/${chat._id}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const getOtherUser = (chat) =>
    chat.participants?.find((p) => p._id !== currentUser?._id) || chat.participants?.[0];

  return (
    <ChatLayout>
      <div className="grid lg:grid-cols-12 h-full">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-6 flex flex-col">
          <div className="mb-5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Welcome, {currentUser?.name || 'User'}! 👋
            </h1>
            <p className="text-xs text-slate-500">@{currentUser?.username}</p>
          </div>

          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search user by @username to add chat..."
              value={searchUsername}
              onChange={(e) => setSearchUsername(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {searchUsername.trim() && (
            <div className="mb-5 bg-blue-50/70 dark:bg-slate-800/80 border border-blue-200 dark:border-slate-700 rounded-2xl p-3 space-y-2">
              <p className="text-xs font-bold text-blue-700 dark:text-blue-400 px-1">
                {searching ? 'Searching...' : 'Username Search Results'}
              </p>

              {!searching && searchResults.length === 0 && (
                <p className="text-xs text-slate-500 px-1 py-2">Is username ka koi user nahi mila.</p>
              )}

              {searchResults.map((u) => (
                <div
                  key={u._id}
                  className="flex items-center justify-between bg-white dark:bg-slate-900 p-2.5 rounded-xl shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <img src={u.avatar} alt={u.name} className="w-9 h-9 rounded-full object-cover" />
                    <div>
                      <p className="text-xs font-bold">{u.name}</p>
                      <p className="text-[11px] text-slate-500">@{u.username}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleAddOrOpenChat(u)}
                    className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add Chat
                  </button>
                </div>
              ))}
            </div>
          )}

          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">Your Chats</h2>
          <div className="space-y-2.5 overflow-y-auto">
            {chats.length === 0 && (
              <p className="text-xs text-slate-400 py-4">
                Abhi koi chat nahi hai. Upar username search karke chat add karein.
              </p>
            )}

            {chats.map((chat) => {
              const other = getOtherUser(chat);
              return (
                <div
                  key={chat._id}
                  onClick={() => navigate(`/chat/${chat._id}`)}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer transition"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={other?.avatar}
                      alt={other?.name}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                    <div>
                      <h3 className="font-semibold text-sm">{other?.name}</h3>
                      <p className="text-[11px] text-blue-600">@{other?.username}</p>
                      <p className="text-xs text-slate-500 truncate max-w-[160px] mt-0.5">
                        {chat.lastMessage || 'Start chatting...'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400">{chat.lastMessageTime}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden lg:flex lg:col-span-7 flex-col items-center justify-center p-8 text-center">
          <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-3xl flex items-center justify-center mb-4">
            <Send className="w-9 h-9" />
          </div>
          <h3 className="text-xl font-bold">Real-Time Chat Ready</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            Left side me kisi user ka username search karke chat add karein aur live baat karein.
          </p>
        </div>
      </div>
    </ChatLayout>
  );
}
