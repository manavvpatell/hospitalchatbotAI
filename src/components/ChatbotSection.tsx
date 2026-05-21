/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Sparkles, Send, Clock, CornerDownRight, ShieldCheck, HeartPulse } from "lucide-react";
import { ChatMessage } from "../types";

interface ChatbotSectionProps {
  chatHistory: ChatMessage[];
  setChatHistory: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onBookingTrigger: (serviceId?: string) => void;
}

const CHAT_PROMPT_PILLS = [
  { text: "What services do you offer?", id: "p-services" },
  { text: "What doctors are available?", id: "p-docs" },
  { text: "What are the consult prices?", id: "p-pricing" },
  { text: "Where is the hospital located?", id: "p-address" },
  { text: "How do I book an appointment?", id: "p-booking" }
];

export default function ChatbotSection({ chatHistory, setChatHistory, onBookingTrigger }: ChatbotSectionProps) {
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to lowest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isLoading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsgId = `usr-${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMsgId,
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedHistory = [...chatHistory, userMessage];
    setChatHistory(updatedHistory);
    setInputText("");
    setIsLoading(true);

    try {
      // Map ChatMessage structure into clean server-expected simplified histories
      const requestMessages = updatedHistory.map(msg => ({
        role: msg.role === "model" ? "model" : "user",
        text: msg.text
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: requestMessages })
      });

      if (!response.ok) {
        throw new Error("Server communication broken.");
      }

      const data = await response.json();

      const modelMessage: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: "model",
        text: data.text || "I was unable to formulate a response. Please request assistance from our human support desk.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatHistory(prev => [...prev, modelMessage]);
    } catch (err: any) {
      console.error(err);
      const errorMessage: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        role: "model",
        text: `⚠️ I encountered a network fluctuation while checking with our hospital core server: "${err.message}". However, you can still book appointments directly using the Quick Registration form!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePillClick = (text: string) => {
    handleSendMessage(text);
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(inputText);
  };

  return (
    <div className="flex flex-col h-[650px] bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Bot Header */}
      <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-teal-500 flex items-center justify-center border border-teal-400 font-mono font-bold text-white shadow-inner animate-pulse">
              H
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-slate-900 rounded-full"></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold tracking-tight">Hope Crest Reception</h2>
              <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold bg-teal-500/20 text-teal-300">
                <Sparkles className="w-2.5 h-2.5 text-teal-400" /> GEMINI AI
              </span>
            </div>
            <p className="text-xs text-slate-400">Medical Services & Appointments Advisor</p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-emerald-950/40 text-emerald-400 px-2.5 py-1 rounded-full text-xs font-medium border border-emerald-500/20">
          <HeartPulse className="w-3.5 h-3.5" />
          Active Desk
        </div>
      </div>

      {/* Safety Notice Banner */}
      <div className="bg-amber-50/70 border-b border-amber-100/50 px-4 py-2 flex items-center gap-2 text-xs text-amber-800">
        <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0" />
        <span className="leading-tight">
          Disclaimer: This AI Assistant answers generic clinic questions. In emergency cases, consult a certified physician.
        </span>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-slate-50/50">
        {chatHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center h-full max-w-sm mx-auto space-y-3">
            <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center border border-teal-100 shadow-2xs">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No Consultation History Yet</h3>
            <p className="text-xs text-slate-500">
              Inquire about medical consult costs, doctors, specialized treatment departments, or booking steps to begin!
            </p>
          </div>
        ) : (
          chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
            >
              {/* Avatar block */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold leading-none select-none flex-shrink-0 border shadow-2xs ${
                  msg.role === "user"
                    ? "bg-teal-500 text-white border-teal-400"
                    : msg.id.includes("err")
                    ? "bg-rose-100 text-rose-700 border-rose-200"
                    : "bg-slate-800 text-teal-400 border-slate-700 font-mono"
                }`}
              >
                {msg.role === "user" ? "P" : "H"}
              </div>

              {/* Text Balloon */}
              <div className="flex flex-col max-w-[80%] space-y-1">
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-line shadow-2xs border ${
                    msg.role === "user"
                      ? "bg-teal-600 font-medium text-white border-teal-500 rounded-tr-none"
                      : msg.id.includes("err")
                      ? "bg-rose-50 border-rose-100 text-rose-900 rounded-tl-none font-medium"
                      : "bg-white border-slate-100 text-slate-800 rounded-tl-none"
                  }`}
                >
                  {msg.text}
                </div>
                {/* Meta details */}
                <div className="flex items-center gap-1.5 px-1 justify-start text-[10px] text-slate-400">
                  <Clock className="w-3 h-3 text-slate-300" />
                  <span>{msg.timestamp}</span>
                  <span className="text-slate-300">|</span>
                  <span>{msg.role === "user" ? "Patient" : "Hope Crest Support"}</span>
                </div>
              </div>
            </div>
          ))
        )}

        {/* Typing bubble */}
        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-800 text-teal-400 flex items-center justify-center text-xs font-mono font-bold border border-slate-700">
              H
            </div>
            <div className="flex flex-col max-w-[80%]">
              <div className="bg-white border border-slate-100 px-4 py-3 rounded-2xl rounded-tl-none shadow-2xs flex items-center gap-1">
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestion pills */}
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 overflow-x-auto whitespace-nowrap flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1">
          <CornerDownRight className="w-3 h-3" /> Prompts:
        </span>
        {CHAT_PROMPT_PILLS.map((pill) => (
          <button
            key={pill.id}
            id={pill.id}
            onClick={() => handlePillClick(pill.text)}
            className="inline-block px-3 py-1.5 bg-white border border-slate-200 hover:border-teal-400 hover:bg-teal-50 text-slate-600 hover:text-teal-800 rounded-full text-xs font-medium cursor-pointer transition-all duration-200 active:scale-95"
          >
            {pill.text}
          </button>
        ))}
      </div>

      {/* Input container */}
      <form onSubmit={onFormSubmit} className="p-4 border-t border-slate-100 bg-white flex gap-2">
        <input
          id="chat-input-text"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask about cardiology fees, pediatricians, appointments..."
          disabled={isLoading}
          className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 disabled:bg-slate-50 disabled:text-slate-400"
        />
        <button
          id="chat-send-btn"
          type="submit"
          disabled={!inputText.trim() || isLoading}
          className="p-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-medium cursor-pointer transition-colors flex Items-center justify-center disabled:bg-slate-100 disabled:text-slate-300"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
