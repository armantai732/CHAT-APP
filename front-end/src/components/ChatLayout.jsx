import React from 'react';
import Sidebar from './Sidebar';

export default function ChatLayout({ children }) {
  return (
    <div className="flex h-screen bg-[#f4f7fc] dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden">
      <Sidebar />
      <main className="flex-1 h-full overflow-y-auto pb-16 md:pb-0">
        {children}
      </main>
    </div>
  );
}