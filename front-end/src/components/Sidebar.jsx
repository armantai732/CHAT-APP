import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { MessageSquare, Users, UserPlus, Phone, Settings, MessageCircle, LogOut } from 'lucide-react';
import { currentUser as fallbackUser } from '../data/mockData';

export default function Sidebar() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(sessionStorage.getItem('chatpro_user') || 'null');
  const user = storedUser || fallbackUser;

  const navItems = [
    { path: '/dashboard', label: 'Chats', icon: MessageSquare },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = () => {
    sessionStorage.removeItem('chatpro_user');
    sessionStorage.removeItem('chatpro_token');
    navigate('/login');
  };

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex flex-col justify-between w-60 bg-[#0d1936] text-white h-screen p-4 shrink-0">
        <div>
          {/* Logo */}
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-3 px-2 py-3 mb-6 cursor-pointer"
          >
            <div className="bg-blue-600 p-2 rounded-xl">
              <MessageCircle className="w-6 h-6 text-white fill-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">ChatPro</span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2">
          {/* Bottom User Profile Card */}
          <div
            onClick={() => navigate('/profile')}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer transition"
          >
            <div className="relative">
              <img
                src={user.avatar || fallbackUser.avatar}
                alt={user.name}
                className="w-10 h-10 rounded-full object-cover"
              />
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#0d1936] rounded-full"></span>
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate">{user.name}</p>
              <p className="text-xs text-emerald-400 truncate">
                {user.username ? `@${user.username}` : 'Online'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium text-red-300 hover:bg-red-500/10 hover:text-red-200 transition"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-around py-2 z-50">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${
                  isActive ? 'text-blue-600' : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
