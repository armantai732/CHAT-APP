import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Mail, AtSign, Sparkles, ShieldCheck } from 'lucide-react';
import ChatLayout from '../components/ChatLayout';
import { apiRequest } from '../api';
import { currentUser as fallbackUser } from '../data/mockData';

export default function ProfilePage() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(sessionStorage.getItem('chatpro_user') || 'null');

  const [profile, setProfile] = useState(
    storedUser || {
      ...fallbackUser,
      username: 'arman_patel',
      email: 'arman@example.com',
    }
  );

  useEffect(() => {
    if (!storedUser?._id) return;

    const fetchLatestProfile = async () => {
      try {
        const freshUser = await apiRequest(`/users/${storedUser._id}`);
        setProfile(freshUser);
        sessionStorage.setItem('chatpro_user', JSON.stringify(freshUser));
      } catch (err) {
        console.error('Failed to refresh profile from DB:', err.message);
      }
    };

    fetchLatestProfile();
  }, [storedUser?._id]);

  return (
    <ChatLayout>
      <div className="min-h-full bg-gradient-to-b from-slate-50 via-white to-slate-100/70 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 p-4 sm:p-6 md:p-10">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-amber-400/60 hover:shadow-sm transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              onClick={() => navigate('/edit-profile')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold shadow-md hover:opacity-95 transition"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          </div>

          {/* Hero Identity Card (Round Avatar Only) */}
          <div className="relative rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Round Avatar */}
              <div className="relative shrink-0">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 bg-gradient-to-tr from-amber-400 via-amber-200 to-blue-500 shadow-lg">
                  <img
                    src={profile.avatar || fallbackUser.avatar}
                    alt={profile.name}
                    className="w-full h-full rounded-full object-cover bg-slate-100 dark:bg-slate-800"
                  />
                </div>
                <span
                  title="Online"
                  className="absolute bottom-2 right-2 w-4 h-4 rounded-full bg-emerald-500 ring-4 ring-white dark:ring-slate-900"
                />
              </div>

              {/* User Details */}
              <div className="flex-1 text-center sm:text-left space-y-2">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {profile.name}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/50">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Online
                  </span>
                </div>

                {profile.username && (
                  <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                    @{profile.username}
                  </p>
                )}

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                  {profile.about || 'Hey there! I am using ChatPro.'}
                </p>
              </div>
            </div>
          </div>

          {/* Profile Information Grid */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>About</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
                {profile.about || 'Hey there! I am using ChatPro.'}
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Account Status</span>
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 pt-1">
                Active & Synced with Database
              </p>
            </div>

            {profile.username && (
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AtSign className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-400">Username</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    @{profile.username}
                  </p>
                </div>
              </div>
            )}

            {profile.email && (
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-400">Email Address</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {profile.email}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ChatLayout>
  );
}
