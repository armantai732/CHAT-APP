
import React, { useState, useEffect } from 'react';
import {
  User,
  Bell,
  Shield,
  Palette,
  Ban,
  Check,
  Lock,
  Type,
} from 'lucide-react';

import ChatLayout from '../components/ChatLayout';

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'
).replace(/\/+$/, '');

const getToken = () => {
  return sessionStorage.getItem('chatpro_token') || '';
};

const getStoredUser = () => {
  try {
    return JSON.parse(
      sessionStorage.getItem('chatpro_user') || '{}'
    );
  } catch {
    return {};
  }
};

const getUserId = () => {
  const storedUser = getStoredUser();

  return (
    storedUser._id ||
    storedUser.id ||
    storedUser.user?._id ||
    storedUser.user?.id ||
    ''
  );
};

const apiRequest = async (endpoint, method = 'GET', body = null) => {
  const token = getToken();

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  if (body) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const contentType = response.headers.get('content-type') || '';

  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(
      data?.message || `Request failed (${response.status})`
    );
  }

  return data;
};

const settingsApi = {
  fetchSettings: () => apiRequest('/settings'),

  updateSettings: (payload) =>
    apiRequest('/settings', 'PUT', payload),

  fetchBlockedUsers: () =>
    apiRequest('/users/blocked'),

  unblockUser: (userId) =>
    apiRequest(`/users/blocked/${userId}`, 'DELETE'),

  changePassword: (payload) =>
    apiRequest('/auth/change-password', 'POST', payload),

  fetchProfile: (userId) =>
    apiRequest(`/users/${userId}`),
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');

  const [toast, setToast] = useState({
    show: false,
    message: '',
    error: false,
  });

  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  // Profile data from database
  const [profile, setProfile] = useState({
    name: '',
    username: '',
    email: '',
    status: 'Online',
    avatar: '',
  });

  // Notifications
  const [notifs, setNotifs] = useState({
    msg: true,
    group: true,
    call: true,
    sound: true,
  });

  // Privacy
  const [privacy, setPrivacy] = useState({
    lastSeen: 'everyone',
    profilePhoto: 'everyone',
    readReceipts: true,
    twoFactor: false,
  });

  // Password
  const [showPasswordBox, setShowPasswordBox] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });

  const [passwordSaving, setPasswordSaving] = useState(false);

  // Appearance
  const [theme, setTheme] = useState(
    localStorage.getItem('theme') || 'light'
  );

  const [fontSize, setFontSize] = useState(
    Number(localStorage.getItem('chatFontSize')) || 15
  );

  // Blocked users
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [unblockingId, setUnblockingId] = useState(null);

  const showToast = (message, error = false) => {
    setToast({
      show: true,
      message,
      error,
    });

    setTimeout(() => {
      setToast({
        show: false,
        message: '',
        error: false,
      });
    }, 2500);
  };

  // Fetch logged-in user's profile from MongoDB
  const loadProfile = async () => {
    const userId = getUserId();

    if (!userId) {
      throw new Error('User ID sessionStorage mein nahi mila.');
    }

    setProfileLoading(true);

    try {
      const userData = await settingsApi.fetchProfile(userId);

      const user = userData.user || userData;

      setProfile({
        name: user.name || '',
        username: user.username
          ? `@${user.username.replace(/^@/, '')}`
          : '',
        email: user.email || '',
        status: 'Online',
        avatar: user.avatar || '',
      });
    } finally {
      setProfileLoading(false);
    }
  };

  // Load all settings
  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        // Profile is fetched separately so settings API errors
        // do not prevent the profile from loading.
        try {
          await loadProfile();
        } catch (error) {
          console.error('Profile Load Error:', error.message);

          if (mounted) {
            showToast(error.message, true);
          }
        }

        // Settings API
        try {
          const settingsData = await settingsApi.fetchSettings();

          if (!mounted) return;

          if (settingsData?.notifs) {
            setNotifs((prev) => ({
              ...prev,
              ...settingsData.notifs,
            }));
          }

          if (settingsData?.privacy) {
            setPrivacy((prev) => ({
              ...prev,
              ...settingsData.privacy,
            }));
          }

          if (settingsData?.theme) {
            setTheme(settingsData.theme);
          }

          if (typeof settingsData?.fontSize === 'number') {
            setFontSize(settingsData.fontSize);
          }
        } catch (error) {
          console.error('Settings Load Error:', error.message);
        }

        // Blocked users API
        try {
          const blockedData = await settingsApi.fetchBlockedUsers();

          if (mounted && Array.isArray(blockedData)) {
            setBlockedUsers(blockedData);
          }
        } catch (error) {
          console.error('Blocked Users Load Error:', error.message);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  // Apply theme
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    localStorage.setItem('theme', theme);
  }, [theme]);

  // Apply font size
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--chat-font-size',
      `${fontSize}px`
    );

    localStorage.setItem('chatFontSize', String(fontSize));
  }, [fontSize]);

  // Save settings
  const syncSettingsToDb = async (payload) => {
    try {
      await settingsApi.updateSettings(payload);
      showToast('Settings saved to database');
    } catch (error) {
      console.error('Settings Save Error:', error.message);
      showToast('Settings API unavailable', true);
    }
  };

  // Unblock user
  const handleUnblockUser = async (userId) => {
    setUnblockingId(userId);

    try {
      await settingsApi.unblockUser(userId);

      setBlockedUsers((prev) =>
        prev.filter((user) => (user._id || user.id) !== userId)
      );

      showToast('User unblocked successfully');
    } catch (error) {
      showToast(error.message || 'Could not unblock user', true);
    } finally {
      setUnblockingId(null);
    }
  };

  // Change password
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (
      !passwords.currentPassword ||
      !passwords.newPassword
    ) {
      showToast('Dono passwords bharna zaroori hai', true);
      return;
    }

    setPasswordSaving(true);

    try {
      await settingsApi.changePassword(passwords);

      setPasswords({
        currentPassword: '',
        newPassword: '',
      });

      setShowPasswordBox(false);

      showToast('Password updated successfully');
    } catch (error) {
      showToast(error.message || 'Password update failed', true);
    } finally {
      setPasswordSaving(false);
    }
  };

  const menuItems = [
    { id: 'profile', label: 'Profile Settings', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacy', label: 'Privacy & Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'blocked', label: 'Blocked Users', icon: Ban },
  ];

  return (
    <ChatLayout>
      <div className="max-w-4xl mx-auto p-4 sm:p-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Settings
          </h1>

          {toast.show && (
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                toast.error
                  ? 'bg-red-500/10 text-red-600 border-red-500/20'
                  : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
              }`}
            >
              <Check className="w-4 h-4" />
              {toast.message}
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-12 gap-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm">

          {/* Sidebar Menu */}
          <div className="md:col-span-4 space-y-1 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 pb-4 md:pb-0 md:pr-4">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>

                  {item.id === 'blocked' && blockedUsers.length > 0 && (
                    <span className="text-xs bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                      {blockedUsers.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Main Panel */}
          <div className="md:col-span-8">

            {loading ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                Loading settings...
              </p>
            ) : (
              <>

                {/* PROFILE */}
                {activeTab === 'profile' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        Profile Settings
                      </h3>

                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await loadProfile();
                            showToast('Profile refreshed');
                          } catch (error) {
                            showToast(error.message, true);
                          }
                        }}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Refresh
                      </button>
                    </div>

                    {profileLoading ? (
                      <p className="text-sm text-slate-400">
                        Loading profile...
                      </p>
                    ) : (
                      <>
                        <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                          {profile.avatar ? (
                            <img
                              src={profile.avatar}
                              alt="Profile"
                              className="w-14 h-14 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center text-lg font-bold">
                              {profile.name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                          )}

                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {profile.name || 'Name not available'}
                            </p>

                            <p className="text-xs text-slate-500">
                              {profile.username || 'Username not available'}
                            </p>

                            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
                              {profile.status}
                            </p>
                          </div>
                        </div>

                        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                          <div className="py-3 flex justify-between gap-4">
                            <span className="text-slate-500">Full Name</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {profile.name || 'Not available'}
                            </span>
                          </div>

                          <div className="py-3 flex justify-between gap-4">
                            <span className="text-slate-500">Username</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {profile.username || 'Not available'}
                            </span>
                          </div>

                          <div className="py-3 flex justify-between gap-4">
                            <span className="text-slate-500">Email</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {profile.email || 'Not available'}
                            </span>
                          </div>

                          <div className="py-3 flex justify-between gap-4">
                            <span className="text-slate-500">Account Status</span>
                            <span className="font-medium text-emerald-600">
                              Verified
                            </span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* NOTIFICATIONS */}
                {activeTab === 'notifications' && (
                  <div className="space-y-5">
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      Notifications
                    </h3>

                    <div className="space-y-4 text-sm">
                      {[
                        {
                          key: 'msg',
                          title: 'New Message Notifications',
                          desc: 'Direct message alerts',
                        },
                        {
                          key: 'group',
                          title: 'Group Notifications',
                          desc: 'Group chat alerts',
                        },
                        {
                          key: 'call',
                          title: 'Call Notifications',
                          desc: 'Incoming call ring & banner',
                        },
                        {
                          key: 'sound',
                          title: 'Sound Effects',
                          desc: 'Message send/receive sound',
                        },
                      ].map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center justify-between gap-4 cursor-pointer"
                        >
                          <div>
                            <p className="font-medium text-slate-800 dark:text-slate-200">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.desc}
                            </p>
                          </div>

                          <input
                            type="checkbox"
                            checked={Boolean(notifs[item.key])}
                            onChange={(e) => {
                              const updated = {
                                ...notifs,
                                [item.key]: e.target.checked,
                              };

                              setNotifs(updated);
                              syncSettingsToDb({ notifs: updated });
                            }}
                            className="w-4 h-4 accent-blue-600 cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* PRIVACY */}
                {activeTab === 'privacy' && (
                  <div className="space-y-6">
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      Privacy & Security
                    </h3>

                    <div className="space-y-4 text-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            Last Seen
                          </p>
                          <p className="text-xs text-slate-500">
                            Who can see your activity status
                          </p>
                        </div>

                        <select
                          value={privacy.lastSeen}
                          onChange={(e) => {
                            const updated = {
                              ...privacy,
                              lastSeen: e.target.value,
                            };

                            setPrivacy(updated);
                            syncSettingsToDb({ privacy: updated });
                          }}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                        >
                          <option value="everyone">Everyone</option>
                          <option value="contacts">Contacts</option>
                          <option value="nobody">Nobody</option>
                        </select>
                      </div>

                      <label className="flex items-center justify-between cursor-pointer">
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            Read Receipts
                          </p>
                          <p className="text-xs text-slate-500">
                            Show read confirmation
                          </p>
                        </div>

                        <input
                          type="checkbox"
                          checked={Boolean(privacy.readReceipts)}
                          onChange={(e) => {
                            const updated = {
                              ...privacy,
                              readReceipts: e.target.checked,
                            };

                            setPrivacy(updated);
                            syncSettingsToDb({ privacy: updated });
                          }}
                          className="w-4 h-4 accent-blue-600"
                        />
                      </label>

                      <label className="flex items-center justify-between cursor-pointer">
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            Two-Factor Authentication
                          </p>
                          <p className="text-xs text-slate-500">
                            Extra login verification
                          </p>
                        </div>

                        <input
                          type="checkbox"
                          checked={Boolean(privacy.twoFactor)}
                          onChange={(e) => {
                            const updated = {
                              ...privacy,
                              twoFactor: e.target.checked,
                            };

                            setPrivacy(updated);
                            syncSettingsToDb({ privacy: updated });
                          }}
                          className="w-4 h-4 accent-blue-600"
                        />
                      </label>
                    </div>

                    {/* Change Password */}
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswordBox((prev) => !prev)
                        }
                        className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline"
                      >
                        <Lock className="w-4 h-4" />
                        Change Password
                      </button>

                      {showPasswordBox && (
                        <form
                          onSubmit={handlePasswordSubmit}
                          className="mt-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-3 text-sm"
                        >
                          <input
                            type="password"
                            placeholder="Current Password"
                            value={passwords.currentPassword}
                            onChange={(e) =>
                              setPasswords((prev) => ({
                                ...prev,
                                currentPassword: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />

                          <input
                            type="password"
                            placeholder="New Password"
                            value={passwords.newPassword}
                            onChange={(e) =>
                              setPasswords((prev) => ({
                                ...prev,
                                newPassword: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />

                          <div className="flex gap-2">
                            <button
                              type="submit"
                              disabled={passwordSaving}
                              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-xs font-medium"
                            >
                              {passwordSaving
                                ? 'Saving...'
                                : 'Save Password'}
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowPasswordBox(false)}
                              className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                )}

                {/* APPEARANCE */}
                {activeTab === 'appearance' && (
                  <div className="space-y-6">
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      Appearance
                    </h3>

                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-3">
                        Theme Mode
                      </p>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        {['light', 'dark'].map((mode) => (
                          <label
                            key={mode}
                            className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer capitalize transition ${
                              theme === mode
                                ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-900/20 text-blue-600 font-medium'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <span>{mode} Mode</span>

                            <input
                              type="radio"
                              name="theme"
                              checked={theme === mode}
                              onChange={() => {
                                setTheme(mode);
                                syncSettingsToDb({ theme: mode });
                              }}
                              className="accent-blue-600"
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Font Size */}
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="font-size-slider"
                          className="flex items-center gap-2 text-sm font-medium"
                        >
                          <Type className="w-4 h-4 text-blue-600" />
                          Font Size Controller
                        </label>

                        <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                          {fontSize}px
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400">
                          12px
                        </span>

                        <input
                          id="font-size-slider"
                          type="range"
                          min="12"
                          max="22"
                          step="1"
                          value={fontSize}
                          onChange={(e) =>
                            setFontSize(Number(e.target.value))
                          }
                          onMouseUp={() =>
                            syncSettingsToDb({ fontSize })
                          }
                          onTouchEnd={() =>
                            syncSettingsToDb({ fontSize })
                          }
                          className="w-full accent-blue-600 cursor-pointer"
                        />

                        <span className="text-xs text-slate-400">
                          22px
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                        <p className="text-[11px] text-slate-400 mb-1">
                          Preview
                        </p>

                        <p
                          style={{ fontSize: `${fontSize}px` }}
                          className="text-slate-800 dark:text-slate-200"
                        >
                          Yeh sample chat message hai — font size
                          controller se badal raha hai.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* BLOCKED USERS */}
                {activeTab === 'blocked' && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        Blocked Users
                      </h3>

                      <p className="text-xs text-slate-500 mt-0.5">
                        Blocked users list database se load hoti hai.
                      </p>
                    </div>

                    {blockedUsers.length === 0 ? (
                      <div className="text-center py-10 text-slate-400 text-sm border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                        No blocked users.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {blockedUsers.map((user) => {
                          const userId = user._id || user.id;

                          return (
                            <div
                              key={userId}
                              className="py-3 flex items-center justify-between"
                            >
                              <div className="flex items-center gap-3">
                                {user.avatar ? (
                                  <img
                                    src={user.avatar}
                                    alt={user.name}
                                    className="w-9 h-9 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-semibold text-sm">
                                    {user.name?.charAt(0) || 'U'}
                                  </div>
                                )}

                                <div>
                                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                                    {user.name}
                                  </p>

                                  <p className="text-xs text-slate-500">
                                    {user.username}
                                    {user.blockedAt
                                      ? ` • ${user.blockedAt}`
                                      : ''}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={unblockingId === userId}
                                onClick={() =>
                                  handleUnblockUser(userId)
                                }
                                className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 rounded-lg border border-red-200 dark:border-red-900/40 transition"
                              >
                                {unblockingId === userId
                                  ? 'Unblocking...'
                                  : 'Unblock'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

              </>
            )}
          </div>
        </div>
      </div>
    </ChatLayout>
  );
}
