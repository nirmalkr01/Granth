"use client";
import Head from "next/head";
import { User as FirebaseUser } from "firebase/auth";
import { User as UserIcon, Pencil, Copy, Check, Loader2, ChevronLeft, ChevronRight, FileText, Globe, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import ChatAreaBackground from "./ChatAreaBackground";
import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { remark } from "remark";
import strip from "strip-markdown";

import CodeBlock from "./CodeBlock";
import SearchStatus from "./SearchStatus";

type BranchInfo = { siblingIds: string[]; currentIndex: number };
type Message = {
  id?: string;
  role: "user" | "ai";
  text: string;
  isLoading?: boolean;
  branchInfo?: BranchInfo;
  filePreviewUrl?: string;
  fileName?: string;
  fileUrl?: string;
  tool_used?: "search" | null;
};

interface ChatAreaProps {
  user: FirebaseUser | null;
  messages: Message[];
  onStartEdit: (index: number) => void;
  onSaveEdit: (index: number, newText: string) => void;
  onCancelEdit: () => void;
  editingMessage: { index: number; text: string } | null;
  onNavigateBranch: (targetMessageId: string) => void;
  onUpdateMessage: (index: number, newText: string) => void;
  isResponding: boolean;
}

function LoadingIndicator() {
  return (
    <div className="flex items-center gap-3 text-gray-600 dark:text-gray-300">
      <Loader2 size={20} className="animate-spin" />
      <span className="text-sm font-sans">Thinking...</span>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex space-x-1 mt-2">
      <span className="w-2 h-2 bg-gray-500 dark:bg-gray-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
      <span className="w-2 h-2 bg-gray-500 dark:bg-gray-300 rounded-full animate-bounce [animation-delay:-0.15s]" />
      <span className="w-2 h-2 bg-gray-500 dark:bg-gray-300 rounded-full animate-bounce" />
    </div>
  );
}

/** Convert \(...\) → $...$ and \[...\] → $$...$$ so remark-math parses it. */
function normalizeTexDelimiters(src: string): string {
  const display = src.replace(/\\\[((?:.|\n)*?)\\\]/g, (_, m) => `$$${m}$$`);
  return display.replace(/\\\((.+?)\\\)/g, (_, m) => `$${m}$`);
}

/** Sanitize problematic Unicode (e.g., U+2011 non-breaking hyphen) so KaTeX won't warn. */
function sanitizeUnicode(src: string): string {
  return src
    // hyphens/dashes (incl. minus sign)
    .replace(/\u2010|\u2011|\u2012|\u2013|\u2014|\u2015|\u2212/g, "-")
    // non-breaking space
    .replace(/\u00A0/g, " ")
    // zero-widths
    .replace(/[\u200B-\u200F\uFEFF]/g, "")
    // smart quotes
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

/** Ensure code-like blocks are fenced, without touching already-fenced code.
 *  NOTE: we only apply this to AI messages (not user messages). */
function enforceCodeBlocks(src: string): string {
  const fenceRe = /```[\s\S]*?```/g;
  const parts: Array<{ type: "text" | "fence"; content: string }> = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = fenceRe.exec(src))) {
    if (m.index > last) parts.push({ type: "text", content: src.slice(last, m.index) });
    parts.push({ type: "fence", content: m[0] });
    last = m.index + m[0].length;
  }
  if (last < src.length) parts.push({ type: "text", content: src.slice(last) });

  const guessLanguage = (block: string): string => {
    if (/\b#include\b|\bstd::/m.test(block)) return "cpp";
    if (/\bpublic\s+class\b|\bSystem\.out\.println\b/m.test(block)) return "java";
    if (/\bdef\b|\bimport\b|\bprint\(|__name__\s*==\s*["']__main__["']/m.test(block)) return "python";
    if (/\bfunction\b|\bconst\b|\blet\b|=>|\bconsole\.log\b/m.test(block)) return "javascript";
    return "";
  };

  const wrapIndents = (s: string) =>
    s.replace(/(?:^|\n)((?:\t| {4}).+(?:\n(?:\t| {4}).+)*)/g, (_match, block: string) => {
      const b = block.replace(/^\n/, "").replace(/\n$/, "");
      const lang = guessLanguage(b);
      return `\n\`\`\`${lang}\n${b}\n\`\`\`\n`;
    });

  const isCodey = (line: string): boolean => {
    const l = line.trim();
    if (!l) return false;
    const patterns = [
      /^#/, /^\/\//, /^\/\*/, /^import\b/, /^from\b/, /^def\b/, /^class\b/,
      /:\s*$/, /^\s*(if|for|while|try|except|with|return|print)\b/,
      /^[A-Za-z_][\w]*\s*=\s*[^=]/, /;\s*$/, /{\s*$/, /^}\s*;?$/,
    ];
    return patterns.some(r => r.test(l));
  };

  const processSegment = (seg: string) => {
    let s = wrapIndents(seg);
    const lines = s.split("\n");
    const out: string[] = [];
    let buf: string[] = [];
    const flush = () => {
      if (buf.length >= 3) {
        const block = buf.join("\n");
        const lang = guessLanguage(block);
        out.push("```" + (lang || "") + "\n" + block + "\n```");
      } else {
        out.push(...buf);
      }
      buf = [];
    };
    for (const line of lines) {
      if (isCodey(line)) buf.push(line);
      else {
        if (buf.length) flush();
        out.push(line);
      }
    }
    if (buf.length) flush();
    return out.join("\n");
  };

  return parts.map(p => (p.type === "fence" ? p.content : processSegment(p.content))).join("");
}

export default function ChatArea({
  user,
  messages,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  editingMessage,
  onNavigateBranch,
  onUpdateMessage,
  isResponding,
}: ChatAreaProps) {
  const [editText, setEditText] = useState("");
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [indianVoice, setIndianVoice] = useState<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const foundVoice = voices.find((voice) => voice.lang === "en-IN");
      if (foundVoice) setIndianVoice(foundVoice);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleSpeak = (textToSpeak: string, messageId: string) => {
    if (speakingMessageId === messageId) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }

    const plainText = String(remark().use(strip, { remove: ["code"] }).processSync(textToSpeak));
    const utterance = new SpeechSynthesisUtterance(plainText);
    if (indianVoice) utterance.voice = indianVoice;
    utterance.onend = () => setSpeakingMessageId(null);
    setSpeakingMessageId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  const handleStartEditing = (index: number, text: string) => {
    setEditText(text);
    onStartEdit(index);
  };
  const handleSaveClick = (index: number) => onSaveEdit(index, editText);
  const handleCopy = (text: string, messageId: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    });
  };

  if (messages.length === 0) {
    if (user) {
      return (
        <main className="relative h-full w-full flex flex-col items-center justify-center text-center p-4 overflow-hidden font-sans">
          <ChatAreaBackground />
          <div className="relative z-10 flex flex-col items-center">
            <Image src="/logo.png" alt="Granth Logo" width={80} height={80} className="rounded-2xl mb-4" priority />
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-gray-200 mb-4">
              How can I help you today?
            </h1>
            <TypingIndicator />
          </div>
        </main>
      );
    }
    return (
      <main className="h-full w-full flex flex-col items-center justify-center text-center p-4 font-sans">
        <Image src="/logo.png" alt="Granth Logo" width={80} height={80} className="rounded-2xl mb-4" priority />
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200">Try Granth</h1>
      </main>
    );
  }

  const renderAvatar = (role: string) => (
    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gray-200 dark:bg-gray-700">
      {role === "user" ? <UserIcon size={20} /> : <Image src="/favicon.ico" alt="Granth AI Avatar" width={24} height={24} />}
    </div>
  );

  return (
    <main className="flex-1 overflow-y-auto font-sans">
      {/* KaTeX stylesheet (safe CDN) */}
      <Head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css"
          integrity="sha384-cpWSSsxW0pXb6g2s1fE3Q+V9bq8f3c5XlR4g2V5c8Q8m3o8C2wz5f7mKQvZqf6QW"
          crossOrigin="anonymous"
        />
      </Head>

      <div className="max-w-4xl mx-auto p-2 sm:p-4 md:p-6 space-y-4">
        {messages.map((msg, i) => {
          if (msg.isLoading) {
            return (
              <div key={`loading-${i}`} className="flex items-start gap-2 md:gap-3 animate-fade-in">
                {renderAvatar("ai")}
                <div className="max-w-lg px-4 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 shadow-md">
                  <LoadingIndicator />
                </div>
              </div>
            );
          }

          const searchPrefix = "Searching the web for: '";
          if (msg.role === "ai" && msg.text.startsWith(searchPrefix)) {
            const query = msg.text.substring(searchPrefix.length, msg.text.lastIndexOf("'"));
            return <SearchStatus key={`search-${i}`} query={query} />;
          }

          const isEditing = editingMessage?.index === i;
          const hasBranch = msg.branchInfo && msg.branchInfo.siblingIds.length > 1;

          // Prep text:
          // - Always normalize TeX delimiters
          // - Sanitize Unicode so KaTeX won't warn
          // - Only AI messages get auto-fenced code blocks
          const source = sanitizeUnicode(msg.text);
          const preparedText =
            msg.role === "ai"
              ? enforceCodeBlocks(normalizeTexDelimiters(source))
              : normalizeTexDelimiters(source);

          return (
            <div key={msg.id || i} className="group animate-fade-in">
              {msg.role === "ai" && msg.tool_used === "search" && !isEditing && (
                <div className="flex items-center gap-2 pl-12 mb-2 text-xs text-gray-500 dark:text-gray-400">
                  <Globe size={14} />
                  <span>Searched the web</span>
                </div>
              )}
              <div className={`flex items-start gap-2 md:gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
                {msg.role === "ai" && renderAvatar(msg.role)}

                {msg.role === "user" && !isEditing && (
                  <div className="flex-shrink-0 self-center">
                    <button
                      onClick={() => handleStartEditing(i, msg.text)}
                      className="p-1.5 rounded-full text-gray-500 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0"
                      disabled={isResponding}
                    >
                      <Pencil size={14} />
                    </button>
                  </div>
                )}

                <div
                  className={`relative flex flex-col min-w-0 max-w-[85%] md:max-w-xl shadow-md ${
                    msg.role === "user"
                      ? "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-50 rounded-3xl rounded-br-lg"
                      : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200 rounded-3xl rounded-bl-lg"
                  }`}
                >
                  {(msg.fileUrl || msg.filePreviewUrl) && (
                    <div className="p-2 border-b border-gray-200 dark:border-gray-600">
                      {(msg.fileUrl &&
                        (msg.fileUrl.endsWith(".png") ||
                          msg.fileUrl.endsWith(".jpg") ||
                          msg.fileUrl.endsWith(".jpeg"))) ||
                      msg.filePreviewUrl?.startsWith("blob:http") ? (
                        <Image
                          src={msg.fileUrl || msg.filePreviewUrl!}
                          alt={msg.fileName || "Uploaded image"}
                          width={300}
                          height={300}
                          className="rounded-lg object-contain mx-auto"
                          style={{ height: "auto" }}
                        />
                      ) : (
                        <div className="flex items-center gap-2 p-2 bg-gray-200 dark:bg-gray-800 rounded-lg">
                          <FileText size={24} />
                          <span className="text-sm font-medium">{msg.fileName}</span>
                        </div>
                      )}
                      {msg.fileName && (
                        <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-1">📎 {msg.fileName}</p>
                      )}
                    </div>
                  )}

                  {isEditing ? (
                    <div className="flex flex-col gap-3 px-4 py-2 md:px-5 md:py-3">
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="w-full p-2 rounded-md bg-gray-300/50 dark:bg-gray-600/80 text-gray-800 dark:text-white focus:outline-none resize-none text-sm md:text-base leading-relaxed"
                        rows={Math.max(3, editText.split("\n").length)}
                        autoFocus
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={onCancelEdit}
                          className="px-3 py-1 text-xs font-semibold rounded-md bg-gray-400/50 hover:bg-gray-400/70 text-gray-800 dark:text-gray-50 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleSaveClick(i)}
                          className="px-3 py-1 text-xs font-semibold rounded-md bg-gray-600/50 hover:bg-gray-600/70 text-gray-800 dark:text-gray-50 transition-colors"
                        >
                          Submit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="max-h-[70vh] overflow-auto">
                      <div className="px-4 py-2 md:px-5 md:py-3 overflow-x-auto">
                        <div className="prose prose-sm dark:prose-invert max-w-none break-words">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[[rehypeKatex, { strict: "ignore" }]]}
                            components={{
                              table({ children, ...props }) {
                                return <table className="min-w-full border-collapse" {...props}>{children}</table>;
                              },
                              th({ children, ...props }) {
                                return <th className="border px-2 py-1 text-left bg-gray-200 dark:bg-gray-700" {...props}>{children}</th>;
                              },
                              td({ children, ...props }) {
                                return <td className="border px-2 py-1 align-top" {...props}>{children}</td>;
                              },
                              pre({ children, ...props }) {
                                // Let Markdown render <pre><code> for both roles (no CodeBlock here)
                                return <pre className="overflow-auto rounded-md p-3" {...props}>{children}</pre>;
                              },
                              code({ node, inline, className, children, ...props }) {
                                const match = /language-(\w+)/.exec(className || "");
                                // Only AI messages use the enhanced CodeBlock
                                if (!inline && match && msg.role === "ai") {
                                  return (
                                    <CodeBlock
                                      language={match[1]}
                                      value={String(children).replace(/\n$/, "")}
                                      fullMessageContent={msg.text}
                                      onConversionComplete={(newMarkdown) => onUpdateMessage(i, newMarkdown)}
                                    />
                                  );
                                }
                                // For user or inline code, render plain <code>
                                return (
                                  <code className={className} {...props}>{children}</code>
                                );
                              },
                              h1({ children, ...props }) { return <h1 className="break-words" {...props}>{children}</h1>; },
                              h2({ children, ...props }) { return <h2 className="break-words" {...props}>{children}</h2>; },
                              h3({ children, ...props }) { return <h3 className="break-words" {...props}>{children}</h3>; },
                            }}
                          >
                            {preparedText}
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  )}

                  {msg.role === "ai" && !isEditing && (
                    <div className="absolute bottom-1 right-1 flex items-center">
                      <button
                        onClick={() => handleSpeak(msg.text, msg.id || `${i}`)}
                        className="p-1.5 rounded-full text-gray-500 hover:bg-gray-300 dark:text-gray-400 dark:hover:bg-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        {speakingMessageId === (msg.id || `${i}`) ? <VolumeX size={14} className="text-blue-500" /> : <Volume2 size={14} />}
                      </button>
                      <button
                        onClick={() => handleCopy(msg.text, msg.id || `${i}`)}
                        className="p-1.5 rounded-full text-gray-500 hover:bg-gray-300 dark:text-gray-400 dark:hover:bg-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        {copiedMessageId === (msg.id || `${i}`) ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                      </button>
                    </div>
                  )}
                </div>

                {msg.role === "user" && renderAvatar(msg.role)}
              </div>

              {hasBranch && msg.branchInfo && (
                <div className={`flex items-center gap-2 mt-1 ${msg.role === "user" ? "justify-end pr-12" : "justify-start pl-12"}`}>
                  <button
                    onClick={() => onNavigateBranch(msg.branchInfo!.siblingIds[msg.branchInfo!.currentIndex - 1])}
                    disabled={msg.branchInfo.currentIndex === 0}
                    className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-xs text-gray-500 font-semibold">
                    {msg.branchInfo.currentIndex + 1} / {msg.branchInfo.siblingIds.length}
                  </span>
                  <button
                    onClick={() => onNavigateBranch(msg.branchInfo!.siblingIds[msg.branchInfo!.currentIndex + 1])}
                    disabled={msg.branchInfo.currentIndex >= msg.branchInfo.siblingIds.length - 1}
                    className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
