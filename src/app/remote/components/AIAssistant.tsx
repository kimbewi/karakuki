"use client";

import { useState } from "react";
import { getAIRecommendations } from "@/app/actions/ai";
import { Sparkles, Send, Loader2, Plus, Check, X } from "lucide-react";

interface AIRecommendation {
  videoId: string;
  title: string;
  artist: string;
}

interface Message {
  id: string;
  role: "user" | "ai";
  content?: string;
  recommendations?: AIRecommendation[];
  isError?: boolean;
}

export default function AIAssistant({
  isOpen,
  roomCode,
  onClose,
  onAddToQueue,
}: {
  isOpen: boolean;
  roomCode: string;
  onClose: () => void;
  onAddToQueue: (song: any) => Promise<void> | void;
}) {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [addedVideoIds, setAddedVideoIds] = useState<Set<string>>(new Set());
  const [loadingVideoId, setLoadingVideoId] = useState<string | null>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "ai",
      content:
        "What are you in the mood to sing? Try asking for 'an easy OPM song', 'something like Numb', or 'party vibe songs'.",
    },
  ]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    setInput("");

    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), role: "user", content: userText },
    ]);
    setIsLoading(true);

    const response = await getAIRecommendations(roomCode, userText);

    setIsLoading(false);

    if (!response.success) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "ai",
          content: response.error || "Something went wrong. Please try again.",
          isError: true,
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        role: "ai",
        content: "Here are some recommendations based on your request:",
        recommendations: response.recommendations,
      },
    ]);
  };

  const handleAddSong = async (rec: AIRecommendation) => {
    setLoadingVideoId(rec.videoId);
    await onAddToQueue(rec);
    setAddedVideoIds((prev) => new Set(prev).add(rec.videoId));
    setLoadingVideoId(null);
  };

  return (
    <div 
      className={`fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white sm:max-w-md sm:right-0 sm:left-auto sm:border-l border-slate-800 backdrop-blur-md transition-transform duration-300 ease-in-out ${
        isOpen ? "translate-y-0 sm:translate-x-0" : "translate-y-full sm:translate-x-full"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/60">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-violet-400" />
          <h2 className="font-bold text-lg text-slate-100">Karakuki AI</h2>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            {msg.content && (
              <div
                className={`px-4 py-3 rounded-2xl max-w-[85%] text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-violet-600 text-white rounded-br-none"
                    : msg.isError
                    ? "bg-red-900/40 text-red-200 border border-red-800/60 rounded-bl-none"
                    : "bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none"
                }`}
              >
                {msg.content}
              </div>
            )}

            {msg.recommendations && (
              <div className="w-full mt-3 space-y-3">
                {msg.recommendations.map((rec) => {
                  const isAdded = addedVideoIds.has(rec.videoId);
                  const isAddingThis = loadingVideoId === rec.videoId;

                  return (
                    <div
                      key={rec.videoId}
                      className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col gap-2 shadow-lg"
                    >
                      <div>
                        <h4 className="font-bold text-sm text-slate-100 line-clamp-1">
                          {rec.title}
                        </h4>
                        <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{rec.artist}</p>
                      </div>
                      
                      <button
                        onClick={() => handleAddSong(rec)}
                        disabled={isAdded || isAddingThis}
                        className={`mt-2 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl font-semibold text-xs transition-all active:scale-98 cursor-pointer ${
                          isAdded
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default"
                            : "bg-violet-600 hover:bg-violet-500 text-white shadow-md shadow-violet-900/30"
                        }`}
                      >
                        {isAddingThis ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Adding...</span>
                          </>
                        ) : isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Added to Queue</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add to Queue</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-violet-400 bg-slate-900/50 border border-slate-800/80 w-fit px-4 py-2.5 rounded-2xl">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-xs font-medium text-slate-300">Finding the perfect track...</span>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-slate-800 bg-slate-950">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ask Karakuki AI..."
            className="w-full bg-slate-900 border border-slate-800 rounded-full py-3 pl-4 pr-12 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors shadow-inner"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 p-2 bg-violet-600 rounded-full text-white disabled:opacity-40 disabled:bg-slate-800 hover:bg-violet-500 transition-all cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}