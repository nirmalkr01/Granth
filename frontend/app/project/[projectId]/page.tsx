"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function ProjectWorkspaceRedirectPage() {
    const router = useRouter();

    useEffect(() => {
        // Redirect to the new unified interface
        router.replace('/chat/new');
    }, [router]);

    return (
        <div className="flex flex-col flex-1 min-h-screen items-center justify-center bg-white dark:bg-gray-900">
            <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
            <h1 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mt-4">Redirecting to Workspace...</h1>
            <p className="text-gray-500 mt-2">Workspaces are now managed within the main interface.</p>
        </div>
    );
}