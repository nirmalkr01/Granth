"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FolderGit2, Plus, Loader2 } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

type Project = {
    id: string;
    name: string;
    tech_stack: string;
    createdAt: string;
};

export default function ProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [newProjectName, setNewProjectName] = useState("");
    const [newTechStack, setNewTechStack] = useState("React");
    const router = useRouter();

    useEffect(() => {
        fetchProjects();
    }, []);

    const fetchProjects = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/projects`, { credentials: 'include' });
            if(response.ok) {
                const data = await response.json();
                setProjects(data);
            }
        } catch (error) {
            console.error("Failed to fetch projects", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateProject = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newProjectName.trim()) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/projects`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ name: newProjectName, tech_stack: newTechStack })
            });
            if (response.ok) {
                const newProject = await response.json();
                router.push(`/project/${newProject.id}`);
            } else {
                alert("Failed to create project.");
            }
        } catch (error) {
            console.error("Failed to create project", error);
        }
    };

    return (
        <div className="flex-1 p-8 bg-white dark:bg-gray-900 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold mb-8 text-gray-800 dark:text-gray-200">Projects</h1>

                <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg border dark:border-gray-700 mb-10">
                    <h2 className="text-xl font-semibold mb-4">Create New Project</h2>
                    <form onSubmit={handleCreateProject} className="flex flex-col sm:flex-row gap-4">
                        <input
                            type="text"
                            value={newProjectName}
                            onChange={(e) => setNewProjectName(e.target.value)}
                            placeholder="Project Name (e.g., My Portfolio)"
                            className="flex-1 p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        />
                        <select
                            value={newTechStack}
                            onChange={(e) => setNewTechStack(e.target.value)}
                            className="p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        >
                            <option>React</option>
                            <option>Python</option>
                            <option>Next.js</option>
                            <option>HTML/CSS/JS</option>
                        </select>
                        <button type="submit" className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                            <Plus size={18} />
                            Create
                        </button>
                    </form>
                </div>

                <h2 className="text-xl font-semibold mb-4">Your Projects</h2>
                {isLoading ? (
                    <div className="flex justify-center"><Loader2 className="animate-spin" /></div>
                ) : (
                    <div className="space-y-4">
                        {projects.length > 0 ? projects.map(p => (
                            <div key={p.id} onClick={() => router.push(`/project/${p.id}`)} className="flex justify-between items-center p-4 border dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer">
                                <div className="flex items-center gap-4">
                                    <FolderGit2 className="text-blue-500" />
                                    <div>
                                        <p className="font-semibold">{p.name}</p>
                                        <p className="text-sm text-gray-500">{p.tech_stack}</p>
                                    </div>
                                </div>
                                <p className="text-sm text-gray-400">{new Date(p.createdAt!).toLocaleDateString()}</p>
                            </div>
                        )) : (
                            <p className="text-gray-500">You haven't created any projects yet.</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}