"use client";

import { Wrench, MessageSquare, FolderGit2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";

export type Mode = 'chat' | 'project';

interface ModeSwitcherProps {
    onModeChange: (mode: Mode) => void;
}

export default function ModeSwitcher({ onModeChange }: ModeSwitcherProps) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSelect = (mode: Mode) => {
        onModeChange(mode);
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700"
            >
                <Wrench size={16} />
                <span>Tools</span>
            </button>

            {isOpen && (
                <div className="absolute top-full mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg border dark:border-gray-700 z-50">
                    <button
                        onClick={() => handleSelect('chat')}
                        className="w-full flex items-center gap-3 px-4 py-2 text-sm text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                        <MessageSquare size={16} />
                        <span>Chat</span>
                    </button>
                    <button
                        onClick={() => handleSelect('project')}
                        className="w-full flex items-center gap-3 px-4 py-2 text-sm text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                        <FolderGit2 size={16} />
                        <span>Projects</span>
                    </button>
                </div>
            )}
        </div>
    );
}