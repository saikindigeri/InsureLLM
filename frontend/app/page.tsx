"use client";

import { useState, useRef, useEffect } from "react";

type Source = {
  source: string;
  content: string;
};

type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

type ChatSession = {
  id: string;
  title: string;
  messages: Message[];
};

export default function ChatDashboard() {
  const [sessions, setSessions] = useState<ChatSession[]>([
    { id: "1", title: "New Conversation", messages: [] }
  ]);
  const [activeSessionId, setActiveSessionId] = useState<string>("1");
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];
  const messages = activeSession.messages;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const updateSession = (id: string, updates: Partial<ChatSession>) => {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const createNewChat = () => {
    const newId = Date.now().toString();
    setSessions(prev => [{ id: newId, title: "New Conversation", messages: [] }, ...prev]);
    setActiveSessionId(newId);
    setIsMobileSidebarOpen(false);
  };

  const deleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (sessions.length === 1) {
      setSessions([{ id: Date.now().toString(), title: "New Conversation", messages: [] }]);
      setActiveSessionId(sessions[0].id);
    } else {
      const nextSessions = sessions.filter(s => s.id !== id);
      setSessions(nextSessions);
      if (activeSessionId === id) {
        setActiveSessionId(nextSessions[0].id);
      }
    }
  };

  const handleSubmit = async (e?: React.FormEvent, customInput?: string) => {
    e?.preventDefault();
    const query = customInput || input;
    if (!query.trim() || isLoading) return;
    
    setIsLoading(true);
    setInput("");

    // Generate title for new chat
    if (messages.length === 0) {
      const title = query.length > 30 ? query.substring(0, 30) + "..." : query;
      updateSession(activeSessionId, { title });
    }

    const userMessage: Message = { role: "user", content: query };
    const newMessages = [...messages, userMessage];
    updateSession(activeSessionId, { messages: newMessages });
    
    try {
      const history = messages.map(msg => ({ role: msg.role, content: msg.content }));

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const response = await fetch(`${apiUrl}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query, history }),
      });

      if (!response.ok) throw new Error("Failed to fetch response");

      const data = await response.json();
      
      updateSession(activeSessionId, {
        messages: [...newMessages, { 
          role: "assistant", 
          content: data.answer,
          sources: data.sources
        }]
      });
    } catch (error) {
      console.error("Chat error:", error);
      updateSession(activeSessionId, {
        messages: [...newMessages, { role: "assistant", content: "⚠️ Error connecting to the backend." }]
      });
    } finally {
      setIsLoading(false);
    }
  };

  const kbTopics = [
    { title: "Employee Handbook", desc: "Ask about policies, PTO, and benefits." },
    { title: "Engineering Onboarding", desc: "Architecture, repos, and best practices." },
    { title: "Product Specs", desc: "Roadmap, feature specs, and design docs." },
    { title: "IT Support", desc: "Hardware requests, software licenses, VPN." }
  ];

  const formatSource = (path: string) => {
    try {
      const parts = path.split('/');
      const filename = parts.pop()?.replace('.md', '');
      const folder = parts.pop();
      if (folder && filename) {
        // Capitalize folder name (e.g. "contracts" -> "Contracts")
        return `${folder.charAt(0).toUpperCase() + folder.slice(1)}: ${filename}`;
      }
      return path.replace('.md', '');
    } catch (e) {
      return path;
    }
  };

  return (
    <div className="flex h-screen w-full bg-white font-sans overflow-hidden text-gray-800">
      
      {/* Sidebar Overlay (Mobile) */}
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40 md:hidden" 
          onClick={() => setIsMobileSidebarOpen(false)} 
        />
      )}

      {/* Sidebar (ChatGPT Style) */}
      <div className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 w-[260px] bg-[#f9f9f9] border-r border-gray-200 flex flex-col h-full shrink-0 ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="p-3">
          <button 
            onClick={createNewChat}
            className="flex items-center gap-2 w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            New chat
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-3 space-y-1 pb-4 custom-scrollbar">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4 px-2">
            Recent
          </div>
          {sessions.map(session => (
            <button
              key={session.id}
              onClick={() => { setActiveSessionId(session.id); setIsMobileSidebarOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm truncate flex items-center justify-between group transition-colors ${
                activeSessionId === session.id ? "bg-gray-200 font-medium text-gray-900" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <svg className="w-4 h-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                <span className="truncate">{session.title}</span>
              </div>
              <div 
                onClick={(e) => deleteSession(e, session.id)}
                className={`shrink-0 p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity ${activeSessionId === session.id ? "opacity-100" : ""}`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full relative bg-white">
        
        {/* Header */}
        <header className="h-14 border-b border-gray-100 flex items-center px-4 sm:px-6 shrink-0 bg-white/80 backdrop-blur-sm z-10 sticky top-0">
          <button 
            onClick={() => setIsMobileSidebarOpen(true)}
            className="md:hidden p-2 mr-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-gray-800">
            InsureLLM
          </h1>
          <span className="ml-3 px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-500 uppercase tracking-wider hidden sm:inline-block">
            Knowledge Base
          </span>
        </header>

        {/* Messages / Home Screen */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar scroll-smooth relative">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto animate-fade-in pb-20">
              <div className="w-16 h-16 bg-gray-900 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight mb-8 text-gray-900">
                Explore the Knowledge Base
              </h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {kbTopics.map((topic, idx) => (
                  <button 
                    key={idx}
                    onClick={() => handleSubmit(undefined, `Tell me about ${topic.title.toLowerCase()}`)}
                    className="flex flex-col text-left p-4 rounded-xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm transition-all group"
                  >
                    <span className="text-sm font-semibold text-gray-800 mb-1">{topic.title}</span>
                    <span className="text-xs text-gray-500">{topic.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6 pb-32">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
                  <div className={`w-full max-w-[85%] flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
                    
                    <div className="flex items-center gap-2 mb-1.5 px-1">
                      {msg.role === "user" ? (
                        <>
                          <span className="text-xs font-semibold text-gray-500">You</span>
                        </>
                      ) : (
                        <>
                          <div className="w-5 h-5 rounded-sm bg-gray-900 flex items-center justify-center">
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                          </div>
                          <span className="text-xs font-semibold text-gray-800">InsureLLM</span>
                        </>
                      )}
                    </div>

                    <div className={`px-5 py-3.5 ${
                      msg.role === "user" 
                        ? "bg-gray-100 text-gray-900 rounded-2xl rounded-tr-sm" 
                        : "bg-white border border-gray-200 shadow-sm text-gray-800 rounded-2xl rounded-tl-sm w-full"
                    }`}>
                      <div className="whitespace-pre-wrap text-[15px] leading-relaxed">
                        {msg.content}
                      </div>

                      {/* Sources Rendering */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-gray-100 w-full">
                          <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Sources</div>
                          <div className="flex flex-col gap-2">
                            {msg.sources.map((src, sIdx) => (
                              <details key={sIdx} className="group">
                                <summary className="cursor-pointer text-xs bg-gray-50 border border-gray-200 px-3 py-2 rounded-md text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors list-none font-medium flex items-center gap-2">
                                  <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                  </svg>
                                  {formatSource(src.source)}
                                  <svg className="w-3.5 h-3.5 ml-auto text-gray-400 transform group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                  </svg>
                                </summary>
                                <div className="mt-2 bg-gray-50 border border-gray-200 rounded-md p-3 text-[13px] text-gray-600 leading-relaxed max-h-48 overflow-y-auto custom-scrollbar">
                                  {src.content}
                                </div>
                              </details>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex flex-col items-start animate-fade-in">
                   <div className="flex items-center gap-2 mb-1.5 px-1">
                      <div className="w-5 h-5 rounded-sm bg-gray-900 flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      </div>
                      <span className="text-xs font-semibold text-gray-800">InsureLLM</span>
                  </div>
                  <div className="bg-white border border-gray-200 shadow-sm rounded-2xl rounded-tl-sm px-5 py-4 flex space-x-1.5 items-center">
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }}></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Input Dock */}
        <div className="absolute bottom-6 left-0 right-0 px-4 sm:px-6 pointer-events-none">
          <form onSubmit={(e) => handleSubmit(e)} className="relative flex items-end max-w-3xl mx-auto pointer-events-auto bg-white border border-gray-200 rounded-2xl shadow-lg shadow-gray-200/50 focus-within:border-gray-300 focus-within:ring-4 focus-within:ring-gray-100 transition-all p-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Message InsureLLM..."
              className="w-full bg-transparent border-none py-2.5 px-3 focus:outline-none text-[15px] text-gray-900 placeholder-gray-400 resize-none max-h-32 min-h-[44px] custom-scrollbar"
              disabled={isLoading}
              rows={1}
            />
            <button 
              type="submit" 
              disabled={!input.trim() || isLoading}
              className="p-2 mb-1 mr-1 rounded-xl bg-gray-900 text-white transition-all hover:bg-gray-800 disabled:opacity-30 disabled:hover:bg-gray-900 shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </form>
          <div className="text-center mt-2">
            <span className="text-[10px] text-gray-400 font-medium tracking-wide">
              AI can make mistakes. Verify important information.
            </span>
          </div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 5px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
        
        details > summary { list-style: none; }
        details > summary::-webkit-details-marker { display: none; }
        
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
      `}} />
    </div>
  );
}
