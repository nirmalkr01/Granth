"use client";

import { useState, useEffect } from 'react';
import { X, Loader2, Plus } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

interface InstructionPair {
    id?: string;
    instruction: string;
    response: string;
}

interface CustomInstructionsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function CustomInstructionsModal({ isOpen, onClose }: CustomInstructionsModalProps) {
    const [instructions, setInstructions] = useState<InstructionPair[]>([]);
    const [selectedInstruction, setSelectedInstruction] = useState<InstructionPair | null>(null);
    const [instructionInput, setInstructionInput] = useState('');
    const [responseInput, setResponseInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const fetchInstructions = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/profile/custom-instructions`, { credentials: 'include' });
            if (!res.ok) throw new Error("Failed to fetch");
            const data = await res.json();
            setInstructions(data);
        } catch (err) {
            setError('Failed to load instructions.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchInstructions();
            resetForm();
        }
    }, [isOpen]);

    const resetForm = () => {
        setSelectedInstruction(null);
        setInstructionInput('');
        setResponseInput('');
        setError('');
    };

    const handleSelectInstruction = (inst: InstructionPair) => {
        setSelectedInstruction(inst);
        setInstructionInput(inst.instruction);
        setResponseInput(inst.response);
    };

    const handleSave = async () => {
        setIsLoading(true);
        setError('');
        const isUpdating = !!selectedInstruction;
        const url = isUpdating 
            ? `${API_BASE_URL}/api/profile/custom-instructions/${selectedInstruction.id}` 
            : `${API_BASE_URL}/api/profile/custom-instructions`;
        const method = isUpdating ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ instruction: instructionInput, response: responseInput })
            });
            if (!response.ok) throw new Error('Failed to save.');
            
            await fetchInstructions();
            resetForm();
        } catch (err) {
            setError('Failed to save instruction. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Are you sure you want to delete this instruction?")) return;
        setIsLoading(true);
        try {
            await fetch(`${API_BASE_URL}/api/profile/custom-instructions/${id}`, { method: 'DELETE', credentials: 'include' });
            await fetchInstructions();
            resetForm();
        } catch (err) {
            setError("Failed to delete instruction.");
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
            <div className="relative w-full max-w-4xl h-[90vh] max-h-[700px] bg-white dark:bg-gray-800 rounded-lg shadow-xl m-4 flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex-shrink-0 flex justify-between items-center p-4 border-b dark:border-gray-700">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Custom Instructions</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Left Panel: Saved Instructions */}
                    <div className="w-1/2 border-r dark:border-gray-700 overflow-y-auto p-4 space-y-2">
                        <h3 className="text-lg font-medium mb-2 sticky top-0 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm pb-2">Saved Examples</h3>
                        {isLoading && !instructions.length ? <div className="flex justify-center"><Loader2 className="animate-spin" /></div> : null}
                        {instructions.map(inst => (
                            <div key={inst.id} className={`p-3 rounded-md border cursor-pointer transition-colors ${selectedInstruction?.id === inst.id ? 'bg-blue-50 dark:bg-blue-900/50 border-blue-500' : 'bg-gray-50 dark:bg-gray-900/50 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700/50'}`} onClick={() => handleSelectInstruction(inst)}>
                                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 truncate">User: {inst.instruction}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 truncate">Granth: {inst.response}</p>
                                <div className="flex gap-2 mt-2">
                                    <button onClick={(e) => { e.stopPropagation(); handleSelectInstruction(inst); }} className="text-xs text-blue-600 hover:underline">Edit</button>
                                    <button onClick={(e) => { e.stopPropagation(); inst.id && handleDelete(inst.id); }} className="text-xs text-red-600 hover:underline">Delete</button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* --- MODIFIED: Right panel is restructured to allow scrolling --- */}
                    <div className="w-1/2 p-6 flex flex-col">
                        {/* 1. Scrollable form area */}
                        <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                            <h3 className="text-lg font-medium">{selectedInstruction ? 'Edit Example' : 'Add New Example'}</h3>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">When I say this...</label>
                                <textarea
                                    value={instructionInput}
                                    onChange={(e) => setInstructionInput(e.target.value)}
                                    rows={6}
                                    className="w-full p-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    placeholder="e.g., Explain this concept like I'm five."
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">...Granth should respond like this:</label>
                                <textarea
                                    value={responseInput}
                                    onChange={(e) => setResponseInput(e.target.value)}
                                    rows={6}
                                    className="w-full p-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    placeholder="e.g., Sure, let's break it down in very simple terms!"
                                />
                            </div>
                        </div>
                        
                        {/* 2. Sticky footer area for buttons */}
                        <div className="flex-shrink-0 pt-4">
                           {error && <p className="text-sm text-red-500 mb-2 text-center">{error}</p>}
                           <div className="flex justify-between items-center">
                                <button onClick={resetForm} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md">
                                    <Plus size={16} className="inline mr-1" /> New
                                </button>
                                <button onClick={handleSave} disabled={isLoading || !instructionInput || !responseInput} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-400 flex items-center gap-2">
                                    {isLoading && <Loader2 size={16} className="animate-spin" />}
                                    {selectedInstruction ? 'Update' : 'Save'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}