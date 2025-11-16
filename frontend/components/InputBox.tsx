"use client";
import { useState, useRef, useEffect } from "react";
// --- NEW: Import Square for the stop icon ---
import { Send, Mic, PlusCircle, Paperclip, X, MicOff, Square } from "lucide-react";
import { User as FirebaseUser } from "firebase/auth";

interface InputBoxProps {
  user: FirebaseUser | null;
  onSend: (message: string, file: File | null) => void;
  isResponding: boolean;
  // --- NEW: Prop for the stop handler ---
  onStop: () => void;
}

export default function InputBox({ user, onSend, isResponding, onStop }: InputBoxProps) {
  const [input, setInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isListening, setIsListening] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onresult = (event) => {
        setInput(event.results[0][0].transcript);
      };
      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
      };
      recognitionRef.current = recognition;
    }
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      textarea.style.height = `${scrollHeight}px`;
      if (scrollHeight > 160) {
        textarea.style.overflowY = 'auto';
      } else {
        textarea.style.overflowY = 'hidden';
      }
    }
  }, [input]);

  const handleSendClick = () => {
    if ((!input.trim() && !selectedFile) || !user) return;
    onSend(input, selectedFile);
    setInput("");
    setSelectedFile(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };
  
  const handleAddFileClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleMicClick = () => {
    if (!recognitionRef.current) {
        alert("Sorry, your browser does not support voice recognition.");
        return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setInput("");
      recognitionRef.current.start();
    }
  };

  return (
    <div className="w-full pt-4 pb-8">
      <div className="max-w-4xl mx-auto px-2 sm:px-4">
        {/* --- MODIFIED: Show Stop button when responding --- */}
        {isResponding && (
          <div className="flex justify-center mb-4">
            <button
              onClick={onStop}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
            >
              <Square size={16} />
              Stop generating
            </button>
          </div>
        )}
        <div className="relative flex flex-col p-2 rounded-2xl bg-white dark:bg-gray-800 shadow-2xl border border-black/10 dark:border-white/10">
          
          {selectedFile && (
            <div className="p-2 mb-2 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Paperclip size={16} className="text-gray-500" />
                <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{selectedFile.name}</span>
              </div>
              <button onClick={() => setSelectedFile(null)} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600">
                <X size={16} />
              </button>
            </div>
          )}
          
          <div className="flex items-end">
            <button 
              onClick={handleAddFileClick}
              className="p-2 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
              disabled={!user || isResponding}
            >
              <PlusCircle size={20} />
            </button>
            <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*,.pdf,.doc,.docx"
            />

            <textarea
              ref={textareaRef}
              rows={1}
              className="flex-1 pl-2 pr-20 py-2 resize-none bg-transparent focus:outline-none disabled:cursor-not-allowed max-h-40"
              placeholder={user ? (isResponding ? "Granth is thinking..." : " Let's Talk...") : "Please log in to start a chat"}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && user) {
                  e.preventDefault();
                  handleSendClick();
                }
              }}
              disabled={!user || isResponding}
            />
            <div className="absolute right-3 bottom-3 flex items-center gap-2">
              <button 
                onClick={handleMicClick}
                className={`p-2 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 ${
                  isListening ? 'bg-red-500/20 text-red-500 animate-pulse' : ''
                }`} 
                disabled={!user || isResponding}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              <button
                onClick={handleSendClick}
                disabled={(!input.trim() && !selectedFile) || !user || isResponding}
                className="p-2 rounded-full bg-black text-white hover:bg-gray-800 disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </div>
        <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-3">
          Granth can make mistakes. Consider checking important information.
        </p>
      </div>
    </div>
  );
}