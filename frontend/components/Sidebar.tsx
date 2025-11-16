"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { 
  MessageSquare, User, MoreHorizontal, 
  Settings, LifeBuoy, LogOut, Search, Plus, Trash2,
  FolderGit2,
  Wrench // <-- ADDED: tool icon
} from "lucide-react";
import { User as FirebaseUser } from "firebase/auth";
import Fuse from 'fuse.js';
import CustomInstructionsModal from "./CustomInstructionsModal";

type Chat = { 
  id: string; 
  title: string;
  createdAt: any;
};

// --- NEW: Type definition for Project ---
type Project = {
  id: string;
  name: string;
  createdAt: any;
};

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  user: FirebaseUser | null;
  chats: Chat[];
  projects: Project[]; // --- NEW ---
  handleLogout: () => Promise<void>;
  handleNewChat: () => void;
  handleSelectChat: (chatId: string) => void;
  handleDeleteChat: (chatId: string) => void;
  handleSelectProject: (projectId: string) => void; // --- NEW ---
  handleSelectMode: (mode: 'chat' | 'project') => void; // --- NEW ---
}

const groupHistoryByDate = (items: (Chat[] | Project[])) => {
  const groups = { today: [], yesterday: [], previous: [] };
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  items.forEach(item => {
    const itemDate = item.createdAt?.toDate ? item.createdAt.toDate() : new Date(item.createdAt);
    const itemDay = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate());
    if (itemDay.getTime() === today.getTime()) groups.today.push(item);
    else if (itemDay.getTime() === yesterday.getTime()) groups.yesterday.push(item);
    else groups.previous.push(item);
  });
  return groups;
};


export default function Sidebar({ 
    isOpen, setIsOpen, user, chats, projects, handleLogout, 
    handleNewChat, handleSelectChat, handleDeleteChat,
    handleSelectProject, handleSelectMode 
}: SidebarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isInstructionsModalOpen, setIsInstructionsModalOpen] = useState(false);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [activeChatMenu, setActiveChatMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(280);
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);

  // --- NEW: Local toggle states for Tools + Projects history visibility ---
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [showProjectHistory, setShowProjectHistory] = useState(false);
  
  if (!user) {
    return null;
  }

  const filteredAndGroupedChats = useMemo(() => {
    const trimmedSearch = searchTerm.trim();
    if (!trimmedSearch) return groupHistoryByDate(chats);
    const fuse = new Fuse(chats, { keys: ['title'], threshold: 0.4, minMatchCharLength: 2 });
    const results = fuse.search(trimmedSearch);
    return groupHistoryByDate(results.map(result => result.item));
  }, [chats, searchTerm]);

  // --- NEW: Memoized grouping for projects ---
  const groupedProjects = useMemo(() => groupHistoryByDate(projects), [projects]);

  const handleToggleCollapse = () => {
    const newIsOpenState = !isOpen;
    setIsOpen(newIsOpenState);
    if (newIsOpenState) {
      setWidth(280);
    }
  };

  const handleFooterMenuClick = () => {
    if (!isOpen) {
      setIsOpen(true);
      setWidth(280);
    }
    setIsMenuOpen(prev => !prev);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
      const target = event.target as HTMLElement;
      if (!target.closest('.chat-menu-container')) {
        setActiveChatMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isResizing && sidebarRef.current) {
      const newWidth = e.clientX - sidebarRef.current.getBoundingClientRect().left;
      if (newWidth > 240 && newWidth < 500) setWidth(newWidth);
    }
  }, [isResizing]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  const renderChatGroup = (title: string, chatGroup: Chat[]) => (
    chatGroup.length > 0 && (
      <div>
        <h3 className="px-3 pt-4 pb-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{title}</h3>
        {chatGroup.map((chat) => (
          <div key={chat.id} className="group flex items-center justify-between p-3 rounded-md text-sm cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
            <div onClick={() => handleSelectChat(chat.id)} className="flex items-center gap-3 truncate flex-1">
              <MessageSquare size={16} className="text-gray-500 flex-shrink-0" />
              <span className="truncate">{chat.title}</span>
            </div>
            <div className="relative chat-menu-container">
              <button onClick={() => setActiveChatMenu(activeChatMenu === chat.id ? null : chat.id)} className="p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:bg-gray-300 dark:hover:bg-gray-700"> <MoreHorizontal size={16} /> </button>
              {activeChatMenu === chat.id && (
                <div className="absolute top-full right-0 mt-1 w-32 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10">
                  <button onClick={() => { handleDeleteChat(chat.id); setActiveChatMenu(null); }} className="w-full flex items-center gap-2 p-2 text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-700 text-red-500"> <Trash2 size={14} /> Delete </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    )
  );
  
  // --- NEW: Function to render project groups ---
  const renderProjectGroup = (title: string, projectGroup: Project[]) => (
    projectGroup.length > 0 && (
      <div>
        <h3 className="px-3 pt-4 pb-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{title}</h3>
        {projectGroup.map((project) => (
          <div key={project.id} onClick={() => handleSelectProject(project.id)} className="group flex items-center justify-between p-3 rounded-md text-sm cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
            <div className="flex items-center gap-3 truncate flex-1">
              <FolderGit2 size={16} className="text-gray-500 flex-shrink-0" />
              <span className="truncate">{project.name}</span>
            </div>
            {/* Future location for a project options menu */}
          </div>
        ))}
      </div>
    )
  );
  
  return (
    <>
      <div className={`flex h-full fixed md:relative z-40 transition-all duration-300 ease-in-out ${isOpen ? '' : 'md:w-20'} ${!isOpen && '-translate-x-full md:translate-x-0'}`}>
        <aside ref={sidebarRef} style={{ width: isOpen ? `${width}px` : '80px' }} className="bg-gray-100 dark:bg-gray-950 flex flex-col border-r border-gray-200 dark:border-gray-800 h-full transition-all duration-300 ease-in-out">
          <div className="flex flex-col h-full overflow-hidden p-2.5">
            <div className={`flex items-center w-full mb-4 px-1.5 ${isOpen ? 'justify-between' : 'justify-center'}`}>
              <button onClick={handleToggleCollapse} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"> <Image src="/logo.png" alt="Granth Logo" width={28} height={28} className="rounded-md" /> </button>
              {isOpen && (<button onClick={handleNewChat} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"> <Plus size={20} /> </button>)}
            </div>
            
            {isOpen ? (
              <div className="flex flex-col flex-1 overflow-hidden transition-opacity duration-200">
                {/* --- MODIFIED: Tools Section with clickable header + bigger icon/text --- */}
                <div className="px-1.5 mb-2">
                  <button
                    onClick={() => {
                      setIsToolsOpen(v => {
                        const next = !v;
                        if (!next) setShowProjectHistory(false);
                        return next;
                      });
                    }}
                    className="w-full flex items-center justify-between px-3 pt-2 pb-1 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800/60 rounded-md"
                  >
                    <span className="flex items-center gap-2">
                      <Wrench size={18} className="opacity-90" />
                      <span>Tools</span>
                    </span>
                  </button>

                  {isToolsOpen && (
                    <button
                      onClick={() => {
                        setShowProjectHistory(v => !v);
                        handleSelectMode('project');
                      }}
                      className="mt-1 w-full flex items-center gap-3 p-3 rounded-md text-sm cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
                    >
                      <FolderGit2 size={16} className="text-gray-500 flex-shrink-0" />
                      <span className="font-medium">Projects</span>
                    </button>
                  )}
                </div>

                <div className="relative px-1.5 mt-[0.15rem] mb-2">
                  <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                  <input type="text" placeholder="Search Chats..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} 
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-gray-200 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="flex-1 overflow-y-auto -mx-1 pr-1">
                  {/* --- NEW: Display Project History ONLY when Tools open AND Projects toggled on --- */}
                  {isToolsOpen && showProjectHistory && (
                    <>
                      {renderProjectGroup("Today", groupedProjects.today)}
                      {renderProjectGroup("Yesterday", groupedProjects.yesterday)}
                      {renderProjectGroup("Previous", groupedProjects.previous)}
                      {(projects.length > 0 && chats.length > 0) && <hr className="my-4 border-gray-200 dark:border-gray-800"/>}
                    </>
                  )}

                  {renderChatGroup("Today", filteredAndGroupedChats.today)}
                  {renderChatGroup("Yesterday", filteredAndGroupedChats.yesterday)}
                  {renderChatGroup("Previous", filteredAndGroupedChats.previous)}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 mt-4">
                <button onClick={() => handleSelectMode('project')} className="p-3 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors" title="Projects">
                  <FolderGit2 size={20} />
                </button>
                <button onClick={handleNewChat} className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-colors"> <Plus size={20} /> </button>
              </div>
            )}
            
            <div ref={menuRef} className="relative mt-auto pt-2 border-t border-gray-200 dark:border-gray-800">
              {isMenuOpen && ( 
                <div className="absolute bottom-full left-0 right-0 mb-2 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 w-full"> 
                  <div className="flex items-center gap-2 p-2 border-b border-gray-200 dark:border-gray-700 mb-2">
                    <User size={18} />
                    <span className="text-sm font-medium truncate">{user.email || "User"}</span>
                  </div> 
                  <button 
                    onClick={() => {
                      setIsInstructionsModalOpen(true);
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-md text-sm hover:bg-gray-100 dark:hover:bg-gray-700">
                    <Settings size={16} /> Custom Instructions
                  </button> 
                  <button className="w-full flex items-center gap-2 p-2 rounded-md text-sm hover:bg-gray-100 dark:hover:bg-gray-700"><LifeBuoy size={16} /> Help</button> 
                  <button onClick={handleLogout} className="w-full flex items-center gap-2 p-2 rounded-md text-sm hover:bg-gray-100 dark:hover:bg-gray-700 text-red-500"><LogOut size={16} /> Logout</button>
                </div> 
              )}
              <button onClick={handleFooterMenuClick} className={`w-full flex items-center gap-3 p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors ${isOpen ? 'justify-between' : 'justify-center'}`}>
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center flex-shrink-0">
                    {user.photoURL ? (<Image src={user.photoURL} alt="User" width={32} height={32} className="rounded-full" />) : (<User size={18} />)}
                  </div>
                  {isOpen && <span className="text-sm font-medium truncate">{user.displayName || user.email}</span>}
                </div>
                {isOpen && <MoreHorizontal size={18} className="text-gray-500 flex-shrink-0" />}
              </button>
            </div>
          </div>
        </aside>
        {isOpen && <div onMouseDown={() => setIsResizing(true)} className="w-1 h-full cursor-col-resize bg-transparent hover:bg-blue-500/20 transition-colors hidden md:block" />}
      </div>
      
      <CustomInstructionsModal isOpen={isInstructionsModalOpen} onClose={() => setIsInstructionsModalOpen(false)} />
    </>
  );
}
