"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import ChatArea from "@/components/ChatArea";
import InputBox from "@/components/InputBox";
import { auth } from "@/firebase";
import { onAuthStateChanged, User as FirebaseUser, signOut } from "firebase/auth";
import { FolderGit2, Loader2, ChevronDown } from "lucide-react";

type BranchInfo = { siblingIds: string[]; currentIndex: number };
type Message = {
  id?: string;
  role: "user" | "ai";
  text: string;
  isLoading?: boolean;
  branchInfo?: BranchInfo;
  filePreviewUrl?: string;
  fileName?: string;
  tool_used?: "search" | null;
};
type Chat = { id: string; title: string; createdAt: any };
type Project = { id: string; name: string; tech_stack: string; createdAt: string };

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function ChatPage() {
  const router = useRouter();
  const params = useParams();
  const pageChatId = params.chatId as string;

  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [mode, setMode] = useState<"chat" | "project">("chat");
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [isProjectLoading, setIsProjectLoading] = useState(true);

  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [editingMessage, setEditingMessage] = useState<{ index: number; text: string } | null>(null);
  const [isResponding, setIsResponding] = useState(false);

  // prevent a re-fetch that wipes the streaming UI
  const skipNextFetch = useRef(false);
  const tokenHandled = useRef(false);
  // hold chatId we get from the backend during the first message stream
  const pendingChatIdRef = useRef<string | null>(null);

  // helper: change URL without triggering navigation/remount
  const softReplacePath = (path: string) => {
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", path);
    }
  };

  // ==== scroll management (ChatGPT-like) ====
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const isNearBottom = () => {
    const el = scrollContainerRef.current;
    if (!el) return true;
    const threshold = 120; // px from bottom
    return el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
  };

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    requestAnimationFrame(() => {
      endRef.current?.scrollIntoView({ behavior, block: "end" });
    });
  };

  const handleScroll = () => {
    setIsAtBottom(isNearBottom());
  };
  // ==========================================

  const handleLogout = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/api/session-logout`, { method: "POST", credentials: "include" });
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) setUser(currentUser);
      else router.push("/");
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!user) return;

    const url = new URL(window.location.href);
    const oneTimeToken = url.searchParams.get("token");
    const uid = url.searchParams.get("uid");

    const fetchChats = async (headers?: HeadersInit) => {
      const resp = await fetch(`${API_BASE_URL}/api/chats`, { credentials: "include", headers });
      if (!resp.ok) return { ok: false as const };
      setChats(await resp.json());
      return { ok: true as const };
    };

    const fetchProjects = async () => {
      setIsProjectLoading(true);
      try {
        const resp = await fetch(`${API_BASE_URL}/api/projects`, { credentials: "include" });
        if (resp.ok) setProjects(await resp.json());
      } catch (e) {
        console.error("Failed to fetch projects", e);
      } finally {
        setIsProjectLoading(false);
      }
    };

    const fetchInitialData = async () => {
      if (oneTimeToken && uid && !tokenHandled.current) {
        const headers: HeadersInit = {
          Authorization: `Bearer ${oneTimeToken}`,
          "X-User-ID": uid,
        };
        const r = await fetchChats(headers);
        tokenHandled.current = true;

        router.replace("/chat/new", { scroll: false });

        if (!r.ok) {
          const r2 = await fetchChats();
          if (!r2.ok) {
            console.warn("Not authorized even after token attempt. Returning to home.");
            await handleLogout();
            return;
          }
        }

        await fetchProjects();
        setIsAuthLoading(false);
        return;
      }

      const r = await fetchChats();
      if (!r.ok) {
        console.warn("Session not authorized. Returning to home.");
        await handleLogout();
        return;
      }
      await fetchProjects();
      setIsAuthLoading(false);
    };

    fetchInitialData();
  }, [user, handleLogout, router]);

  useEffect(() => {
    if (isAuthLoading || !user) return;

    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    if (pageChatId && pageChatId !== "new") {
      setCurrentChatId(pageChatId);
      const fetchMessages = async () => {
        const response = await fetch(`${API_BASE_URL}/api/chats/${pageChatId}`, { credentials: "include" });
        if (response.ok) {
          setMessages(await response.json());
          setMode("chat");
          setCurrentProjectId(null);
          setTimeout(() => scrollToBottom("auto"), 0);
        } else {
          router.push("/chat/new");
        }
      };
      fetchMessages();
    } else {
      setCurrentChatId(null);
      setMessages([]);
      setTimeout(() => scrollToBottom("auto"), 0);
    }
  }, [user, pageChatId, isAuthLoading, router]);

  const handleSelectMode = (newMode: "chat" | "project") => {
    setMode(newMode);
    if (newMode === "project") {
      setCurrentChatId(null);
      setMessages([]);
      setCurrentProjectId(null);
      router.push("/chat/new");
    }
  };

  const handleSelectProject = (projectId: string) => {
    setMode("project");
    setCurrentProjectId(projectId);
    setCurrentChatId(null);
    setMessages([]);
  };

  const handleNewChat = () => {
    abortControllerRef.current?.abort();
    setIsResponding(false);
    setMode("chat");
    setCurrentProjectId(null);
    setCurrentChatId(null);
    setMessages([]);
    pendingChatIdRef.current = null;
    router.push("/chat/new");
    setTimeout(() => scrollToBottom("auto"), 0);
  };

  const handleSelectChat = (chatId: string) => router.push(`/chat/${chatId}`);

  const handleDeleteChat = async (chatId: string) => {
    if (!window.confirm("Are you sure you want to delete this chat?")) return;
    try {
      await fetch(`${API_BASE_URL}/api/chats/${chatId}`, { method: "DELETE", credentials: "include" });
      setChats((prev) => prev.filter((c) => c.id !== chatId));
      if (currentChatId === chatId) handleNewChat();
    } catch (error) {
      console.error("Delete failed", error);
    }
  };

  const handleStopGeneration = () => abortControllerRef.current?.abort();

  const handleProjectCommand = async (prompt: string) => {
    if (!prompt.trim() || !user) return;
    setIsResponding(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ prompt }),
      });
      if (response.ok) {
        const newProject = await response.json();
        setProjects((prev) => [newProject, ...prev]);
        handleSelectProject(newProject.id);
      } else alert("Failed to create project.");
    } catch (error) {
      console.error("Failed to create project", error);
      alert("An error occurred while creating the project.");
    } finally {
      setIsResponding(false);
    }
  };

  const handleSendMessage = async (inputText: string, file: File | null) => {
    if (mode === "project") {
      await handleProjectCommand(inputText);
      return;
    }

    if ((!inputText.trim() && !file) || !user) return;
    setIsResponding(true);
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    let userMessage: Message = { role: "user", text: inputText };
    if (file) {
      const isImage = file.type.startsWith("image/");
      userMessage = { ...userMessage, fileName: file.name, filePreviewUrl: isImage ? URL.createObjectURL(file) : "document" };
    }
    const aiPlaceholder: Message = { role: "ai", text: "", isLoading: true };
    setMessages((prev) => [...prev, userMessage, aiPlaceholder]);

    setTimeout(() => {
      if (isNearBottom()) scrollToBottom("auto");
    }, 0);

    let timeoutId: NodeJS.Timeout | null = null;
    try {
      timeoutId = setTimeout(() => abortControllerRef.current?.abort(), 90000);

      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("message", inputText);
        if (currentChatId) formData.append("chatId", currentChatId);
        const response = await fetch(`${API_BASE_URL}/api/chat/upload`, {
          method: "POST",
          body: formData,
          credentials: "include",
          signal
        });
        if (response.ok) {
          const data = await response.json();
          const finalAiMessage: Message = { id: data.aiMessageId, role: "ai", text: data.response };
          const finalUserMessage: Message = {
            ...userMessage,
            id: data.userMessageId,
            filePreviewUrl: userMessage.filePreviewUrl,
            fileName: userMessage.fileName
          };
          setMessages(prev => [...prev.slice(0, -2), finalUserMessage, finalAiMessage]);

          if (!currentChatId && data.chatId) {
            pendingChatIdRef.current = data.chatId;
            const newChat: Chat = { id: data.chatId, title: inputText.substring(0, 50), createdAt: new Date() };
            setChats((prev) => [newChat, ...prev]);
            setCurrentChatId(data.chatId);
          }

          setTimeout(() => scrollToBottom("smooth"), 0);
        } else {
          throw new Error("File upload failed");
        }
      } else {
        const response = await fetch(`${API_BASE_URL}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: inputText, chatId: currentChatId }),
          credentials: "include",
          signal,
        });
        if (!response.body) throw new Error("Response body is null");

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");

        let pendingText = "";
        let fullResponse = "";
        let lastUpdate = Date.now();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (timeoutId) clearTimeout(timeoutId);

          const chunk = decoder.decode(value, { stream: true });
          pendingText += chunk;

          const parts = pendingText.split("\n");
          pendingText = parts.pop() || "";

          for (const part of parts) {
            if (!part.trim()) continue;

            if (part.startsWith("--metadata--")) {
              const metadata = JSON.parse(part.replace("--metadata--", ""));
              setMessages((prev) => {
                const newMessages = [...prev];
                newMessages[newMessages.length - 2].id = metadata.userMessageId;
                if (metadata.tool_used) newMessages[newMessages.length - 1].tool_used = metadata.tool_used;
                return newMessages;
              });

              if (!currentChatId && metadata.chatId) {
                pendingChatIdRef.current = metadata.chatId;
                const newChat: Chat = { id: metadata.chatId, title: inputText.substring(0, 50), createdAt: new Date() };
                setChats((prev) => [newChat, ...prev]);
                setCurrentChatId(metadata.chatId);
              }

              if (isNearBottom()) scrollToBottom("auto");
              continue;
            }

            if (part.startsWith("Searching the web for:")) {
              setMessages((prev) => {
                const newMessages = [...prev];
                const aiMsg = newMessages[newMessages.length - 1];
                if (aiMsg) {
                  aiMsg.text = part.trim();
                  aiMsg.isLoading = false;
                  aiMsg.tool_used = "search";
                }
                return newMessages;
              });
              if (isNearBottom()) scrollToBottom("auto");
              continue;
            }

            fullResponse += part + "\n";
            if (Date.now() - lastUpdate > 200) {
              lastUpdate = Date.now();
              setMessages((prev) => {
                const newMessages = [...prev];
                const aiMsg = newMessages[newMessages.length - 1];
                if (aiMsg) {
                  aiMsg.text = fullResponse.trim();
                  aiMsg.isLoading = false;
                }
                return newMessages;
              });
              if (isNearBottom()) scrollToBottom("auto");
            }
          }
        }

        setMessages((prev) => {
          const newMessages = [...prev];
          const aiMsg = newMessages[newMessages.length - 1];
          if (aiMsg) {
            aiMsg.text = fullResponse.trim();
            aiMsg.isLoading = false;
          }
          return newMessages;
        });

        setTimeout(() => scrollToBottom("smooth"), 0);
      }
    } catch (error: any) {
      if (error.name === "AbortError") {
        setMessages((prev) => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage && lastMessage.role === "ai") {
            lastMessage.text = "Request stopped.";
            lastMessage.isLoading = false;
          }
          return newMessages;
        });
      } else {
        console.error("Sending message failed:", error);
        const errorResponse: Message = { role: "ai", text: "Sorry, an error occurred." };
        setMessages((prev) => [...prev.slice(0, -1), errorResponse]);
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setIsResponding(false);

      if (!pageChatId || pageChatId === "new") {
        const newId = pendingChatIdRef.current;
        if (newId) {
          skipNextFetch.current = true;
          softReplacePath(`/chat/${newId}`);
          pendingChatIdRef.current = null;
        }
      }
    }
  };

  const handleStartEdit = (index: number) => setEditingMessage({ index, text: messages[index].text });
  const handleCancelEdit = () => setEditingMessage(null);

  const handleSaveEdit = async (index: number, newText: string) => {
    const editedMessage = messages[index];
    if (!editedMessage.id || !currentChatId) return;
    setIsResponding(true);
    const loadingMessage: Message = { role: "ai", text: "", isLoading: true };
    setMessages((prev) => [...prev.slice(0, index + 1), loadingMessage]);
    setEditingMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/chat/branch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: currentChatId, messageIdToEdit: editedMessage.id, newText }),
        credentials: "include",
      });
      if (response.ok) setMessages(await response.json());
      else {
        const errorResponse: Message = { role: "ai", text: "Sorry, an error occurred while editing." };
        setMessages((prev) => [...prev.slice(0, -1), errorResponse]);
      }
    } catch (error) {
      console.error("Edit failed:", error);
    } finally {
      setIsResponding(false);
    }
  };

  const handleNavigateBranch = async (targetMessageId: string) => {
    if (!currentChatId) return;
    const response = await fetch(`${API_BASE_URL}/api/chat/navigate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId: currentChatId, targetMessageId }),
      credentials: "include",
    });
    if (response.ok) setMessages(await response.json());
    else alert("Failed to switch conversation version.");
  };

  const handleUpdateMessage = (index: number, newText: string) => {
    setMessages((prevMessages) => {
      const updatedMessages = [...prevMessages];
      if (updatedMessages[index]) updatedMessages[index].text = newText;
      return updatedMessages;
    });
  };

  useEffect(() => {
    const checkScreenSize = () => setIsSidebarOpen(window.innerWidth >= 768);
    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);
    return () => window.removeEventListener("resize", checkScreenSize);
  }, []);

  if (isAuthLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="z-10 text-white">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100 dark:bg-gray-800">
      <Sidebar
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        user={user}
        chats={chats}
        projects={projects}
        handleLogout={handleLogout}
        handleNewChat={handleNewChat}
        handleSelectChat={handleSelectChat}
        handleDeleteChat={handleDeleteChat}
        handleSelectProject={handleSelectProject}
        handleSelectMode={handleSelectMode}
      />
      {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 z-30 bg-black/50 md:hidden"></div>}
      <div className="flex flex-col flex-1 min-h-0">
        <Header user={user} onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
        <div className="relative flex flex-col flex-1 min-h-0 overflow-hidden bg-white dark:bg-gray-900">
          {mode === "project" ? (
            <div className="flex-1 p-8 overflow-y-auto">
              <div className="max-w-4xl mx-auto">
                {currentProjectId ? (
                  <div>
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                      Workspace for: {projects.find((p) => p.id === currentProjectId)?.name}
                    </h1>
                    <p className="text-gray-500 mt-2">Project ID: {currentProjectId}</p>
                    <p className="text-gray-400 mt-8">(This is where the project's chat history and live preview will go)</p>
                  </div>
                ) : (
                  <div>
                    <h1 className="text-3xl font-bold mb-4 text-gray-800 dark:text-gray-200">Projects</h1>
                    <p className="mb-8 text-gray-500 dark:text-gray-400">
                      Select an existing project from the sidebar, or create a new one by describing it in the input box below.
                      <br />
                      Example: <span className="italic">"Create a new portfolio website using React"</span>
                    </p>
                    <h2 className="text-xl font-semibold mb-4">Your Projects</h2>
                    {isProjectLoading ? (
                      <div className="flex justify-center">
                        <Loader2 className="animate-spin" />
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {projects.length > 0 ? (
                          projects.map((p) => (
                            <div
                              key={p.id}
                              onClick={() => handleSelectProject(p.id)}
                              className="flex justify-between items-center p-4 border dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <div className="flex items-center gap-4">
                                <FolderGit2 className="text-blue-500" />
                                <div>
                                  <p className="font-semibold">{p.name}</p>
                                  <p className="text-sm text-gray-500">{p.tech_stack}</p>
                                </div>
                              </div>
                              <p className="text-sm text-gray-400">{new Date(p.createdAt!).toLocaleDateString()}</p>
                            </div>
                          ))
                        ) : (
                          <p className="text-gray-500">You haven't created any projects yet.</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto"
              >
                <ChatArea
                  user={user}
                  messages={messages}
                  onStartEdit={handleStartEdit}
                  onSaveEdit={handleSaveEdit}
                  onCancelEdit={handleCancelEdit}
                  editingMessage={editingMessage}
                  onNavigateBranch={handleNavigateBranch}
                  onUpdateMessage={handleUpdateMessage}
                  isResponding={isResponding}
                />
                <div ref={endRef} />
              </div>

              {!isAtBottom && (
                <button
                  onClick={() => scrollToBottom("smooth")}
                  className="absolute bottom-24 right-6 rounded-full p-2 shadow-md bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
                  aria-label="Jump to latest message"
                  title="Jump to latest"
                >
                  <ChevronDown size={20} />
                </button>
              )}
            </>
          )}
          <InputBox user={user} onSend={handleSendMessage} isResponding={isResponding} onStop={handleStopGeneration} />
        </div>
      </div>
    </div>
  );
}
