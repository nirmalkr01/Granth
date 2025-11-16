"use client";

import { Globe, FileText, Newspaper } from "lucide-react";
import { useState, useEffect } from "react";

// The list of icons we'll cycle through
const icons = [
  <Globe key="globe" size={16} className="text-blue-500" />,
  <FileText key="file" size={16} className="text-green-500" />,
  <Newspaper key="news" size={16} className="text-orange-500" />,
];

interface SearchStatusProps {
  query: string;
}

export default function SearchStatus({ query }: SearchStatusProps) {
  const [currentIconIndex, setCurrentIconIndex] = useState(0);

  // This effect cycles through the icons every 800ms
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIconIndex((prevIndex) => (prevIndex + 1) % icons.length);
    }, 800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-start gap-2 md:gap-3 animate-fade-in pl-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
          {/* Animate the icon switching with a fade effect */}
          <div className="w-4 h-4 flex items-center justify-center transition-opacity duration-300">
             {icons[currentIconIndex]}
          </div>
          <span>Searching for: <strong>{`"${query}"`}</strong></span>
        </div>
        <div className="w-16 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 animate-pulse-fast"></div>
        </div>
      </div>
    </div>
  );
}