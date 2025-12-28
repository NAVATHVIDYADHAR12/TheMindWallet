import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, Send } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type AIAction = {
  action:
    | "START_FOCUS"
    | "RUN_SEARCH"
    | "NAVIGATE"
    | "EXPLAIN"
    | "ADJUST_PRICING"
    | "SET_REMINDER"
    | "VIEW_ANALYTICS"
    | "RESEARCH_CONTENT";
  params: any;
  message: string;
};

interface AIChatProps {
  currentState: {
    balance: number;
    tokensSpent: number;
    earnedTokens: number;
    focusStreak: number;
    inDebt: boolean;
    reelsTokens: number;
  };
  onStartFocus?: (minutes: number) => void;
  onRunSearch?: (query: string) => void;
  onNavigate?: (path: string) => void;
  onSetReminder?: (minutes: number, message: string) => void;
  onShowAnalytics?: (type: string) => void;
}

export function AIChat({ currentState, onStartFocus, onRunSearch, onNavigate, onSetReminder, onShowAnalytics }: AIChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! I'm your MindWallet AI assistant. I can help you start focus sessions, open the distraction-free research agent, or explain how your attention wallet works. What would you like to do?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [researchMode, setResearchMode] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const parseActionFromResponse = (text: string): AIAction | null => {
    try {
      // Try to find JSON in the response
      const jsonMatch = text.match(/\{[^}]+\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.action && parsed.message) {
          return parsed as AIAction;
        }
      }
    } catch {
      // Not a valid action
    }
    return null;
  };

  const executeAction = (action: AIAction) => {
    switch (action.action) {
      case "START_FOCUS":
        if (onStartFocus && action.params.durationMinutes) {
          onStartFocus(action.params.durationMinutes);
          toast({
            title: "Focus session started",
            description: `${action.params.durationMinutes} minutes of protected focus time.`,
          });
        }
        break;
      case "RUN_SEARCH":
        if (onRunSearch && action.params.query) {
          onRunSearch(action.params.query);
          toast({
            title: "Search agent activated",
            description: "Finding distraction-free resources...",
          });
        }
        break;
      case "NAVIGATE":
        if (onNavigate && action.params.path) {
          onNavigate(action.params.path);
        }
        break;
      case "SET_REMINDER":
        if (onSetReminder && action.params.minutes && action.params.message) {
          onSetReminder(action.params.minutes, action.params.message);
          toast({
            title: "Reminder set",
            description: `I'll remind you in ${action.params.minutes} minutes: ${action.params.message}`,
          });
        }
        break;
      case "VIEW_ANALYTICS":
        if (onShowAnalytics && action.params.type) {
          onShowAnalytics(action.params.type);
          toast({
            title: "Analytics loading",
            description: `Showing ${action.params.type} breakdown...`,
          });
        }
        break;
      case "ADJUST_PRICING":
        // Just show explanation, don't actually adjust
        toast({
          title: "Pricing suggestion noted",
          description: "The pricing agent will consider this pattern for future adjustments.",
        });
        break;
      case "EXPLAIN":
        break;
      case "RESEARCH_CONTENT":
        // Research results are displayed inline in the chat, no extra action
        break;
    }
  };

  const streamChat = async (userMessage: Message) => {
    const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mindwallet-chat`;

    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ 
        messages: [...messages, userMessage].map(m => ({ role: m.role, content: m.content })),
        currentState,
      }),
    });

    if (!resp.ok) {
      if (resp.status === 429) {
        toast({
          variant: "destructive",
          title: "Rate limit exceeded",
          description: "Please try again in a moment.",
        });
        throw new Error("Rate limited");
      }
      if (resp.status === 402) {
        toast({
          variant: "destructive",
          title: "Payment required",
          description: "Please add credits to continue using AI features.",
        });
        throw new Error("Payment required");
      }
      throw new Error("Failed to start stream");
    }

    if (!resp.body) throw new Error("No response body");

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = "";
    let streamDone = false;
    let assistantContent = "";

    while (!streamDone) {
      const { done, value } = await reader.read();
      if (done) break;
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") {
          streamDone = true;
          break;
        }

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) {
            assistantContent += content;
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant" && last.id === "streaming") {
                return prev.map((m) => (m.id === "streaming" ? { ...m, content: assistantContent } : m));
              }
              return [...prev, { id: "streaming", role: "assistant", content: assistantContent }];
            });
          }
        } catch {
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }

    // Finalize the assistant message
    setMessages((prev) =>
      prev.map((m) => (m.id === "streaming" ? { ...m, id: `msg-${Date.now()}` } : m))
    );

    // Check if the response contains an action
    const action = parseActionFromResponse(assistantContent);
    if (action) {
      executeAction(action);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { id: `msg-${Date.now()}`, role: "user", content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      await streamChat(userMsg);
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="mw-card-hover h-full animate-fade-in">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            <p className="mw-kpi-label">AI Assistant</p>
          </div>
          <button
            type="button"
            aria-label={researchMode ? "Turn research mode off" : "Turn research mode on"}
            onClick={() => setResearchMode((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.7rem] transition-colors ${
              researchMode
                ? "border-primary/70 bg-primary/15 text-primary"
                : "border-border/70 bg-background/60 text-muted-foreground"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${researchMode ? "bg-primary" : "bg-muted-foreground/70"}`}
            />
            {researchMode ? "Research mode on" : "Chat mode"}
          </button>
        </div>
        <CardTitle className="mt-2 text-base">Ask me anything about your attention wallet</CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          I can help you focus, open the distraction-free research agent, or explain how MindWallet works.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex h-[320px] flex-col gap-3">
        <div
          ref={scrollRef}
          className="mw-soft-scroll flex-1 space-y-3 overflow-y-auto pr-2 text-sm"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-3 py-2 ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "border border-border/70 bg-background/60"
                }`}
              >
                <p className="whitespace-pre-wrap text-[0.8rem] leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-xl border border-border/70 bg-background/60 px-3 py-2">
                <p className="text-[0.8rem] text-muted-foreground">Thinking...</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask me to start focus, search, or explain..."
            className="h-9 flex-1 rounded-xl border border-border/80 bg-background/80 px-3 text-sm outline-none ring-0 transition-[border-color,box-shadow] focus-visible:border-primary focus-visible:mw-focus-ring"
            disabled={isLoading}
          />
          <Button
            type="button"
            size="sm"
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="h-9 px-3"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
