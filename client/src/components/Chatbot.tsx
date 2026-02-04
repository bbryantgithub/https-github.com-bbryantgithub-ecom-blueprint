import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, X, Send, Trash2, Plus, Bot, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  id: number;
  conversationId: number;
  role: string;
  content: string;
  createdAt: string;
}

interface Conversation {
  id: number;
  title: string;
  clientId: number | null;
  createdAt: string;
}

interface ChatbotProps {
  clientId?: number;
  clientName?: string;
}

export function Chatbot({ clientId, clientName }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: conversationsData } = useQuery({
    queryKey: ["/api/chat/conversations", clientId],
    queryFn: async () => {
      const url = clientId ? `/api/chat/conversations?clientId=${clientId}` : "/api/chat/conversations";
      const res = await fetch(url);
      const data = await res.json();
      return (data.conversations || []) as Conversation[];
    },
    enabled: isOpen,
  });

  const { data: conversationData, refetch: refetchMessages } = useQuery({
    queryKey: ["/api/chat/conversations", activeConversationId],
    queryFn: async () => {
      if (!activeConversationId) return null;
      const res = await fetch(`/api/chat/conversations/${activeConversationId}`);
      const data = await res.json();
      return { conversation: data.conversation, messages: (data.messages || []) as Message[] };
    },
    enabled: !!activeConversationId,
  });

  const createConversation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, title: clientName ? `Chat about ${clientName}` : "New Chat" }),
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.conversation) {
        setActiveConversationId(data.conversation.id);
        queryClient.invalidateQueries({ queryKey: ["/api/chat/conversations"] });
      }
    },
  });

  const deleteConversation = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`/api/chat/conversations/${id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      setActiveConversationId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/chat/conversations"] });
    },
  });

  const sendMessage = async () => {
    if (!input.trim() || !activeConversationId || isStreaming) return;

    const userMessage = input;
    setInput("");
    setIsStreaming(true);
    setStreamingMessage("");

    try {
      const response = await fetch(`/api/chat/conversations/${activeConversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.content) {
              setStreamingMessage((prev) => prev + event.content);
            }
            if (event.done) {
              setIsStreaming(false);
              setStreamingMessage("");
              refetchMessages();
            }
          } catch {}
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setIsStreaming(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversationData?.messages, streamingMessage]);

  const messages = conversationData?.messages || [];

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 z-50"
        data-testid="btn-open-chatbot"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </Button>

      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden">
          <div className="p-4 border-b border-slate-700 bg-gradient-to-r from-blue-600/20 to-cyan-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-cyan-400" />
              <span className="font-semibold text-white">Audit Support</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-8 w-8 p-0 text-slate-400 hover:text-white"
              data-testid="btn-close-chatbot"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {!activeConversationId ? (
            <div className="flex-1 p-4 overflow-auto">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm text-slate-400">Conversations</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => createConversation.mutate()}
                  className="h-7 text-xs"
                  data-testid="btn-new-conversation"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  New Chat
                </Button>
              </div>
              <div className="space-y-2">
                {conversationsData?.map((conv) => (
                  <div
                    key={conv.id}
                    className="p-3 bg-slate-800/50 rounded-lg hover:bg-slate-800 cursor-pointer flex items-center justify-between group"
                    onClick={() => setActiveConversationId(conv.id)}
                    data-testid={`conversation-${conv.id}`}
                  >
                    <div>
                      <div className="text-sm text-white">{conv.title}</div>
                      <div className="text-xs text-slate-500">
                        {new Date(conv.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 text-rose-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteConversation.mutate(conv.id);
                      }}
                      data-testid={`btn-delete-conversation-${conv.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
                {conversationsData?.length === 0 && (
                  <div className="text-center py-8 text-slate-500 text-sm">
                    <Bot className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>No conversations yet</p>
                    <p className="text-xs mt-1">Start a new chat to ask about audit findings</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="p-2 border-b border-slate-800 flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveConversationId(null)}
                  className="h-7 text-xs text-slate-400"
                  data-testid="btn-back-to-conversations"
                >
                  ← Back
                </Button>
                <span className="text-xs text-slate-500 truncate flex-1">
                  {conversationData?.conversation?.title}
                </span>
              </div>

              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {msg.role === "assistant" && (
                        <div className="w-7 h-7 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
                          <Bot className="w-4 h-4 text-cyan-400" />
                        </div>
                      )}
                      <div
                        className={`max-w-[80%] p-3 rounded-xl text-sm ${
                          msg.role === "user"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-800 text-slate-200"
                        }`}
                      >
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                      </div>
                      {msg.role === "user" && (
                        <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-blue-400" />
                        </div>
                      )}
                    </div>
                  ))}
                  {streamingMessage && (
                    <div className="flex gap-2 justify-start">
                      <div className="w-7 h-7 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-cyan-400" />
                      </div>
                      <div className="max-w-[80%] p-3 rounded-xl text-sm bg-slate-800 text-slate-200">
                        <div className="whitespace-pre-wrap">{streamingMessage}</div>
                      </div>
                    </div>
                  )}
                  {isStreaming && !streamingMessage && (
                    <div className="flex gap-2 justify-start">
                      <div className="w-7 h-7 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-cyan-400" />
                      </div>
                      <div className="p-3 rounded-xl bg-slate-800">
                        <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              <div className="p-4 border-t border-slate-800">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage();
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about your audit..."
                    className="flex-1 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                    disabled={isStreaming}
                    data-testid="input-chat-message"
                  />
                  <Button
                    type="submit"
                    disabled={!input.trim() || isStreaming}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="btn-send-message"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
