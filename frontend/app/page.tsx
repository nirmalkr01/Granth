"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import ChatArea from "@/components/ChatArea";
import InputBox from "@/components/InputBox";
import AnimatedBackground from "@/components/AnimatedBackground";
import { auth, googleProvider } from "@/firebase";
import { onAuthStateChanged, signInWithPopup } from "firebase/auth";

export default function Home() {
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Do NOT auto-redirect here (that was racing with token navigation).
    const unsubscribe = onAuthStateChanged(auth, () => {
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const uid = result.user.uid;

      const apiUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/session-login`;

      const resp = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_token: idToken }),
        credentials: "include",
      });

      if (resp.ok) {
        const data = await resp.json();
        // Navigate using the one-time token; chat page will consume it once.
        if (data.one_time_token) {
          router.push(`/chat/new?token=${data.one_time_token}&uid=${uid}`);
        } else {
          // Fallback: cookie should still be set; go straight to chat.
          router.push("/chat/new");
        }
      } else {
        await auth.signOut();
        console.error("Backend session login failed.");
      }
    } catch (err: any) {
      if (err?.code !== "auth/popup-closed-by-user") {
        console.error("Google login failed:", err);
      }
    }
  };

  if (isAuthLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-100 dark:bg-gray-900">
        <AnimatedBackground />
        <p className="z-10 text-white">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 h-screen bg-transparent">
      <AnimatedBackground />
      <div className="relative z-10 flex flex-col flex-1 h-full">
        <Header user={null} handleLogin={handleGoogleLogin} />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-6 w-full">
            <ChatArea
              user={null}
              messages={[]}
              onStartEdit={() => { throw new Error("Function not implemented."); }}
              onSaveEdit={() => { throw new Error("Function not implemented."); }}
              onCancelEdit={() => { throw new Error("Function not implemented."); }}
              editingMessage={null}
              onNavigateBranch={() => { throw new Error("Function not implemented."); }}
            />
            <InputBox user={null} onSend={() => {}} />
          </div>
        </div>
      </div>
    </div>
  );
}
