"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Copy, Check, ChevronsUpDown, Loader2, Expand, X, Play, Pencil } from "lucide-react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { dracula } from "@uiw/codemirror-theme-dracula";
import { githubLight } from "@uiw/codemirror-theme-github";
import { EditorView } from "@codemirror/view";

interface CodeBlockProps {
  language: string;
  value: string;
  fullMessageContent: string;
  onConversionComplete: (newMarkdown: string) => void;
}

const LANGUAGES = ["JavaScript", "Python", "Java", "C++", "TypeScript", "HTML", "CSS", "SQL"];
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const customScrollbarTheme = EditorView.theme({
  "& .cm-scroller": {
    "&::-webkit-scrollbar": { width: "6px", height: "6px" },
    "&::-webkit-scrollbar-thumb": { backgroundColor: "rgba(121, 121, 121, 0.4)", borderRadius: "4px" },
    scrollbarWidth: "thin",
    scrollbarColor: "rgba(121,121,121,0.4) transparent",
  },
});

export default function CodeBlock({
  language: initialLanguage,
  value: initialValue,
  fullMessageContent,
  onConversionComplete,
}: CodeBlockProps) {
  const [isCopied, setIsCopied] = useState(false);
  const { theme } = useTheme();
  const [isMounted, setIsMounted] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const [currentCode, setCurrentCode] = useState(initialValue);
  const [currentLanguage, setCurrentLanguage] = useState(initialLanguage);
  const [isConverting, setIsConverting] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const [stdin, setStdin] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => setIsMounted(true), []);
  useEffect(() => {
    setCurrentCode(initialValue);
    setCurrentLanguage(initialLanguage);
    setOutput(null);
  }, [initialValue, initialLanguage]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(currentCode).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const handleLanguageChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    const targetLanguage = event.target.value;
    if (targetLanguage === currentLanguage) return;

    setIsConverting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/code/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ full_markdown_content: fullMessageContent, target_language: targetLanguage }),
      });
      if (!response.ok) throw new Error("Failed to convert code");
      const data = await response.json();
      onConversionComplete(data.converted_markdown);
    } catch (error) {
      console.error("Conversion failed:", error);
      alert(`Failed to convert code to ${targetLanguage}.`);
    } finally {
      setIsConverting(false);
    }
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput("Running code...");
    try {
      const response = await fetch(`${API_BASE_URL}/api/code/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ source_code: currentCode, language: currentLanguage, stdin }),
      });
      const data = await response.json();
      if (!response.ok) setOutput(`Error: ${data.detail || "An unknown error occurred."}`);
      else setOutput(data.output);
    } catch (error) {
      setOutput("Failed to connect to the execution server.");
      console.error("Run code failed:", error);
    } finally {
      setIsRunning(false);
    }
  };

  if (!isMounted) {
    return <div className="my-2 h-24 w-full bg-gray-200 dark:bg-gray-900 animate-pulse rounded-lg"></div>;
  }

  const getLanguageExtension = (lang: string) => {
    const l = lang.toLowerCase();
    if (l === "javascript" || l === "typescript") return javascript({ jsx: true, typescript: true });
    if (l === "python") return python();
    if (l === "java") return java();
    if (l === "c++") return cpp();
    return javascript();
  };

  return (
    <>
      <div className="relative my-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 text-xs text-gray-200 bg-gray-800 border-b border-gray-700">
          <div className="flex items-center gap-4">
            <div className="relative">
              <select
                value={currentLanguage}
                onChange={handleLanguageChange}
                disabled={isConverting || isRunning}
                className="bg-transparent font-sans pl-1 pr-6 appearance-none focus:outline-none disabled:opacity-50"
              >
                <option value={currentLanguage} disabled>{currentLanguage}</option>
                {["JavaScript","Python","Java","C++","TypeScript","HTML","CSS","SQL"]
                  .filter((lang) => lang.toLowerCase() !== currentLanguage.toLowerCase())
                  .map((lang) => (
                    <option key={lang} value={lang} className="bg-white text-black dark:bg-gray-800 dark:text-gray-200">
                      {lang}
                    </option>
                ))}
              </select>
              <ChevronsUpDown size={14} className="absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <button onClick={() => setIsEditing(!isEditing)} className="flex items-center gap-1.5 font-sans">
              <Pencil size={14} />
              {isEditing ? "View" : "Edit"}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleRunCode} disabled={isRunning || isConverting} className="flex items-center gap-1.5 font-sans disabled:opacity-50">
              {isRunning ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
              {isRunning ? "Running..." : "Run"}
            </button>
            <button onClick={handleCopyCode} className="flex items-center gap-1.5 font-sans">
              {isCopied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
              {isCopied ? "Copied" : "Copy"}
            </button>
            <button onClick={() => setIsFullScreen(true)} className="flex items-center gap-1.5 font-sans">
              <Expand size={14} />
            </button>
          </div>
        </div>

        {isConverting && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
            <Loader2 size={24} className="animate-spin text-white" />
          </div>
        )}
        <div className="w-full overflow-x-auto">
          <CodeMirror
            value={currentCode}
            onChange={(value) => setCurrentCode(value)}
            theme={theme === "dark" ? dracula : githubLight}
            extensions={[getLanguageExtension(currentLanguage), customScrollbarTheme]}
            readOnly={!isEditing}
            editable={isEditing}
            style={{ fontFamily: "var(--font-geist-mono)", fontSize: "0.875rem", width: "100%" }}
            basicSetup={{ foldGutter: false, dropCursor: false, allowMultipleSelections: false, indentOnInput: false }}
          />
        </div>
      </div>

      <div className="mt-2 mb-2 grid grid-cols-1 md:grid-cols-2 gap-2">
        <div className="text-xs font-mono border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-black/20">
          <h4 className="font-sans font-bold text-gray-500 dark:text-gray-400 p-3 border-b border-gray-200 dark:border-gray-700">
            Input (stdin)
          </h4>
          <textarea
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            placeholder="Enter input for your code here. Each line is a separate input."
            className="w-full h-24 p-3 bg-transparent focus:outline-none resize-none text-gray-700 dark:text-gray-300"
          />
        </div>
        <div className="text-xs font-mono border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-black/20">
          <h4 className="font-sans font-bold text-gray-500 dark:text-gray-400 p-3 border-b border-gray-200 dark:border-gray-700">
            Output
          </h4>
          {output !== null ? (
            <pre className="whitespace-pre-wrap p-3 text-gray-700 dark:text-gray-300">{output}</pre>
          ) : (
            <div className="p-3 text-gray-400 font-sans">Run code to see output.</div>
          )}
        </div>
      </div>

      {isFullScreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative flex flex-col w-[95vw] h-[90vh] max-w-6xl border border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-[#282a36]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 text-xs text-gray-200 bg-gray-800 border-b border-gray-700 flex-shrink-0">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <select
                    value={currentLanguage}
                    onChange={handleLanguageChange}
                    disabled={isConverting || isRunning}
                    className="bg-transparent font-sans pl-1 pr-6 appearance-none focus:outline-none disabled:opacity-50"
                  >
                    <option value={currentLanguage} disabled>{currentLanguage}</option>
                    {LANGUAGES.filter((lang) => lang.toLowerCase() !== currentLanguage.toLowerCase()).map((lang) => (
                      <option key={lang} value={lang} className="bg-white text-black dark:bg-gray-800 dark:text-gray-200">
                        {lang}
                      </option>
                    ))}
                  </select>
                  <ChevronsUpDown size={14} className="absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <button onClick={() => setIsEditing(!isEditing)} className="flex items-center gap-1.5 font-sans">
                  <Pencil size={14} />
                  {isEditing ? "View" : "Edit"}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={handleRunCode} disabled={isRunning || isConverting} className="flex items-center gap-1.5 font-sans disabled:opacity-50">
                  {isRunning ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                  {isRunning ? "Running..." : "Run"}
                </button>
                <button onClick={handleCopyCode} className="flex items-center gap-1.5 font-sans">
                  {isCopied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                  {isCopied ? "Copied" : "Copy"}
                </button>
                <button onClick={() => setIsFullScreen(false)} className="flex items-center gap-1.5 font-sans">
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto">
              <CodeMirror
                value={currentCode}
                onChange={(value) => setCurrentCode(value)}
                theme={theme === "dark" ? dracula : githubLight}
                extensions={[getLanguageExtension(currentLanguage), customScrollbarTheme]}
                readOnly={!isEditing}
                editable={isEditing}
                style={{ fontFamily: "var(--font-geist-mono)", fontSize: "0.95rem", width: "100%" }}
                height="100%"
                basicSetup={{ foldGutter: false, dropCursor: false, allowMultipleSelections: false, indentOnInput: false }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
