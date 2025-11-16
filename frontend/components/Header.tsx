"use client";

import { useState, useRef, useEffect } from "react";
import { Share2, Menu, MoreHorizontal, Flag, Sun, Moon } from "lucide-react";
import { User as FirebaseUser } from "firebase/auth";
import { useTheme } from "next-themes"; // Import the hook from next-themes

interface HeaderProps {
  user: FirebaseUser | null;
  onToggleSidebar?: () => void;
  handleLogin?: () => Promise<void>;
}

export default function Header({ user, onToggleSidebar, handleLogin }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useTheme(); // Get theme state and setter from next-themes

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuRef]);

  // The rest of the component's JSX remains exactly the same.
  if (!user) {
    return (
      <header className="flex items-center justify-end px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="p-2 rounded-full text-gray-500 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button onClick={handleLogin} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 dark:text-gray-200 dark:bg-gray-800 dark:border-gray-700 dark:hover:bg-gray-700 transition-colors shadow-sm">
            Sign In
          </button>
        </div>
      </header>
    );
  }
  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm sticky top-0 z-10">
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button onClick={onToggleSidebar} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 md:hidden">
            <Menu size={20} />
          </button>
        )}
        <h1 className="text-lg font-semibold">Granth</h1>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={toggleTheme} className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800">
          <Share2 size={18} />
        </button>
        <div ref={menuRef} className="relative">
          <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800">
            <MoreHorizontal size={18} />
          </button>
          {isMenuOpen && (
            <div className="absolute top-full right-0 mt-2 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
              <button className="w-full flex items-center gap-2 p-2 text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-700">
                <Flag size={16} /> Report
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}