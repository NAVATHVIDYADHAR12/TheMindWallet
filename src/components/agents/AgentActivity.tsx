import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, Clock } from "lucide-react";
import { useMemo } from "react";

type AgentEvent = {
  id: string;
  timestamp: Date;
  agent: string;
  action: string;
  description: string;
};

interface AgentActivityProps {
  tokensSpent: number;
  earnedTokens: number;
  focusStreak: number;
  guardianAlerts: number;
}

export function AgentActivity({
  tokensSpent,
  earnedTokens,
  focusStreak,
  guardianAlerts,
}: AgentActivityProps) {
  const recentActivity: AgentEvent[] = useMemo(() => {
    const now = new Date();
    const activity: AgentEvent[] = [
      {
        id: "1",
        timestamp: new Date(now.getTime() - 1000 * 60 * 15),
        agent: "Pricing Agent",
        action: "Adjusted pricing",
        description: "Increased reels cost due to late-night usage pattern",
      },
      {
        id: "2",
        timestamp: new Date(now.getTime() - 1000 * 60 * 45),
        agent: "Focus Agent",
        action: "Awarded tokens",
        description: `Completed 25-min focus session (+10 tokens)`,
      },
      {
        id: "3",
        timestamp: new Date(now.getTime() - 1000 * 60 * 120),
        agent: "Guardian",
        action: "Sent alert",
        description: "Detected rapid app switching pattern",
      },
      {
        id: "4",
        timestamp: new Date(now.getTime() - 1000 * 60 * 180),
        agent: "Search Agent",
        action: "Completed search",
        description: "Found distraction-free DSA resources (saved 11 tokens)",
      },
    ];
    return activity;
  }, []);

  const formatTime = (date: Date) => {
    const diff = Math.floor((Date.now() - date.getTime()) / 1000 / 60);
    if (diff < 60) return `${diff}m ago`;
    const hours = Math.floor(diff / 60);
    return `${hours}h ago`;
  };

  return (
    <Card className="mw-card-hover animate-fade-in">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-primary" />
          <p className="mw-kpi-label">Agent Activity</p>
        </div>
        <CardTitle className="text-base">What your agents did recently</CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Real-time feed of automated actions taken to protect your exam focus.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {recentActivity.map((event) => (
            <div
              key={event.id}
              className="flex gap-3 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5 text-sm animate-fade-in"
            >
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{event.agent}</span>
                  <Badge variant="outline" className="text-[0.65rem]">
                    {event.action}
                  </Badge>
                  <span className="ml-auto text-[0.7rem] text-muted-foreground">
                    {formatTime(event.timestamp)}
                  </span>
                </div>
                <p className="text-[0.78rem] text-muted-foreground">{event.description}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
