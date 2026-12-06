import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ArrowLeft, Loader2 } from 'lucide-react';
import ChatLayout from '../components/ChatLayout';
import { apiRequest, uploadFile } from '../api';
import { currentUser as fallbackUser } from '../data/mockData';

export default function EditProfilePage() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(sessionStorage.getItem('chatpro_user') || 'null');

  const [name, setName] = useState(storedUser?.name || fallbackUser.name);
  const [username, setUsername] = useState(storedUser?.username || '');
  const [about, setAbout] = useState(storedUser?.about || 'Hey there! I am using ChatPro.');
  const [avatar, setAvatar] = useState(storedUser?.avatar || fallbackUser.avatar);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadFile(file);
      if (uploaded?.fileUrl) {
        setAvatar(uploaded.fileUrl);
      }
    } catch (err) {
      setError(err.message || 'Photo upload nahi ho payi.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    if (!storedUser?._id) {
      setError('Database me save karne ke liye pehle login karein.');
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest(`/users/${storedUser._id}`, 'PUT', {
        name,
        username,
        about,
        avatar,
      });

      sessionStorage.setItem('chatpro_user', JSON.stringify(data.user));
      navigate('/profile');
    } catch (err) {
      setError(err.message || 'Profile update fail ho gaya.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ChatLayout>
      <div className="max-w-2xl mx-auto p-4 sm:p-6 md:p-8">
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold">Edit Profile</h1>
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6"
        >
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-xs font-medium p-3 rounded-xl">
              {error}
            </div>
          )}

          {/* Round Avatar Upload */}
          <div className="flex flex-col items-center">
            <div className="relative">
              <img
                src={avatar || fallbackUser.avatar}
                alt={name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-blue-50 dark:ring-slate-800"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-full shadow-md transition"
              >
                {uploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-blue-600 font-semibold mt-2.5 hover:underline"
            >
              {uploadingPhoto ? 'Uploading Photo...' : 'Change Photo'}
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">About</label>
            <textarea
              rows="3"
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={saving || uploadingPhoto}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl shadow-md transition"
          >
            {saving ? 'Saving to Database...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </ChatLayout>
  );
}
