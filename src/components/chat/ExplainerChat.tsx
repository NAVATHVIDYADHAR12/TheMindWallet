import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Sparkles } from "lucide-react";

interface ChatMessage {
  id: number;
  from: "user" | "bot";
  text: string;
}

const initialMessages: ChatMessage[] = [
  {
    id: 1,
    from: "bot",
    text: "Hi, I’m the MindWallet guide bot. I can explain how your attention wallet, agents, and automation work.",
  },
  {
    id: 2,
    from: "bot",
    text: "Ask things like ‘How does the pricing agent work?’ or ‘What happens if I go into attention debt?’",
  },
];

const explain = (question: string): string => {
  const q = question.toLowerCase();

  if (q.includes("wallet") || q.includes("tokens")) {
    return "MindWallet gives you a daily token budget. High-dopamine apps spend more tokens per minute, while learning and focus sessions earn them back. The goal is to keep your balance positive over the day.";
  }
  if (q.includes("guardian")) {
    return "The Attention Guardian watches for risky patterns like late-night usage, rapid app switching, and long scroll sessions. When it sees a risk, it nudges you with gentle alerts before distraction becomes a habit.";
  }
  if (q.includes("pricing") || q.includes("cost") || q.includes("dopamine")) {
    return "The Dopamine Pricing Agent changes the cost of apps in real time. Reels and similar apps become more expensive when you use them late at night, for long stretches, or open them repeatedly. Learning apps stay cheap so your exam prep feels rewarding, not restricted.";
  }
  if (q.includes("debt") || q.includes("collector") || q.includes("recover")) {
    return "If you spend more tokens than your budget, you enter attention debt. The Attention Debt Collector doesn’t punish you—it suggests a short focus task. Once you complete it, your wallet recovers and high-cost apps unlock again.";
  }
  if (q.includes("search") || q.includes("agent") || q.includes("browse")) {
    return "Instead of opening a browser full of recommendations, the Distraction-Free Search Agent fetches and summarises results for you. It hides ads, shorts, and sidebars, and costs fewer tokens than manual searching.";
  }
  if (q.includes("focus") || q.includes("streak")) {
    return "Focus mode gives you protected 10 or 25 minute blocks. Completing a block earns tokens and strengthens your streak with gentle decay—missing a day softens, not resets, your progress.";
  }

  return "MindWallet treats your attention like exam money. Autonomous agents watch how you use your time, price distraction, suggest recovery, and automate searching so that screens support your goals instead of stealing them.";
};

export const ExplainerChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [nextId, setNextId] = useState(initialMessages.length + 1);
  const [isThinking, setIsThinking] = useState(false);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;

    const userMessage: ChatMessage = { id: nextId, from: "user", text: trimmed };
    const answer = explain(trimmed);
    const botMessage: ChatMessage = {
      id: nextId + 1,
      from: "bot",
      text: answer,
    };

    setIsThinking(true);
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    // Small delay to feel conversational
    window.setTimeout(() => {
      setMessages((prev) => [...prev, botMessage]);
      setNextId((id) => id + 2);
      setIsThinking(false);
    }, 450);
  };

  return (
    <Card className="mw-card-hover h-full animate-fade-in">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="mw-kpi-label">MindWallet Guide Bot</p>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
              Learn how the system works
            </CardTitle>
          </div>
          <span className="mw-chip-soft flex items-center gap-1 text-[0.7rem]">
            <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Ask me about any agent
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex h-[260px] flex-col gap-3 text-sm">
        <ScrollArea className="mw-soft-scroll flex-1 rounded-xl border border-border/70 bg-background/60 px-3 py-2.5">
          <div className="flex flex-col gap-2">
            {messages.map((m) => (
              <div
                key={m.id}
                className={
                  m.from === "bot"
                    ? "max-w-full rounded-xl bg-primary/5 px-3 py-2 text-[0.8rem] text-foreground animate-fade-in"
                    : "ml-auto max-w-full rounded-xl bg-secondary px-3 py-2 text-[0.8rem] text-foreground animate-fade-in"
                }
              >
                {m.text}
              </div>
            ))}
            {isThinking && (
              <div className="mt-1 inline-flex max-w-max items-center gap-1 rounded-full bg-muted px-3 py-1 text-[0.7rem] text-muted-foreground animate-pulse">
                <span>Thinking</span>
                <span className="inline-flex gap-0.5">
                  <span>.</span>
                  <span>.</span>
                  <span>.</span>
                </span>
              </div>
            )}
          </div>
        </ScrollArea>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Ask how an agent works…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSend();
            }}
            className="h-9 text-sm"
          />
          <Button
            type="button"
            size="sm"
            onClick={handleSend}
            disabled={isThinking}
            className="hover-scale text-xs font-semibold uppercase tracking-[0.14em]"
          >
            Ask
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ExplainerChat;
