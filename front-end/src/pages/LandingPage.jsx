import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, ArrowRight, Check } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eef4ff] via-white to-[#dce8ff] text-slate-900 flex flex-col">
      {/* Navbar */}
      <header className="max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-blue-600 p-2 rounded-xl shadow-md shadow-blue-600/20">
            <MessageCircle className="w-6 h-6 text-white fill-white" />
          </div>
          <span className="text-xl font-bold text-slate-900">ChatPro</span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <a href="#home" className="text-blue-600 font-semibold">Home</a>
          <a href="#features" className="hover:text-blue-600">Features</a>
          <a href="#about" className="hover:text-blue-600">About</a>
          <a href="#contact" className="hover:text-blue-600">Contact</a>
        </nav>

        <Link
          to="/signup"
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg shadow-md shadow-blue-600/20 transition"
        >
          Get Started
        </Link>
      </header>

      {/* Hero Section */}
      <section className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 grid md:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight text-slate-900">
            Stay Connected <br />
            <span className="text-blue-600">Always</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-md">
            Chat with your friends, family and the world — anytime, anywhere. Modern, fast & secure messaging platform.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-7 py-3.5 rounded-xl shadow-lg shadow-blue-600/30 transition"
            >
              Start Chatting <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>

        {/* Phone Preview Card */}
        <div className="flex justify-center">
          <div className="w-80 bg-white rounded-[2.5rem] p-4 shadow-2xl border-8 border-slate-900">
            <div className="bg-blue-600 text-white p-4 rounded-t-2xl flex items-center gap-3">
              <MessageCircle className="w-6 h-6 fill-white" />
              <div>
                <p className="font-bold text-sm">Friends Group</p>
                <p className="text-xs text-blue-100">12 Members • Online</p>
              </div>
            </div>
            <div className="bg-slate-50 p-4 space-y-3 h-72 flex flex-col justify-end rounded-b-2xl">
              <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm text-xs max-w-[80%]">
                Hello Bro ❤️
              </div>
              <div className="bg-blue-600 text-white p-3 rounded-2xl rounded-tr-none shadow-sm text-xs max-w-[80%] self-end">
                Hey! How are you? <Check className="inline w-3 h-3" />
              </div>
              <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm text-xs max-w-[80%]">
                Welcome All 🙏
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}