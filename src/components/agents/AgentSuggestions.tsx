import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Brain, Clock, ShieldAlert, TrendingUp, X } from "lucide-react";
import { useState } from "react";

type AgentSuggestion = {
  id: string;
  agent: "guardian" | "pricing" | "debt-collector" | "focus";
  title: string;
  description: string;
  action: () => void;
  actionLabel: string;
  priority: "high" | "medium" | "low";
};

interface AgentSuggestionsProps {
  inDebt: boolean;
  balance: number;
  reelsUsageHigh: boolean;
  lateNightUsage: boolean;
  onStartFocus: (minutes: number) => void;
  onOpenSettings?: () => void;
}

export function AgentSuggestions({
  inDebt,
  balance,
  reelsUsageHigh,
  lateNightUsage,
  onStartFocus,
}: AgentSuggestionsProps) {
  const [dismissed, setDismissed] = useState<string[]>([]);

  const suggestions: AgentSuggestion[] = [];

  // Debt Collector suggestions
  if (inDebt) {
    suggestions.push({
      id: "debt-recovery",
      agent: "debt-collector",
      title: "Attention Debt Recovery Required",
      description: `Your wallet is ${Math.abs(balance)} tokens in debt. Complete a focus session to unlock high-cost apps.`,
      action: () => onStartFocus(25),
      actionLabel: "Start 25-min Recovery",
      priority: "high",
    });
  }

  // Guardian suggestions
  if (lateNightUsage) {
    suggestions.push({
      id: "late-night-alert",
      agent: "guardian",
      title: "Late-Night Usage Pattern Detected",
      description: "Guardian noticed you're using attention-heavy apps late. Try scheduling morning focus blocks instead.",
      action: () => onStartFocus(10),
      actionLabel: "Schedule Morning Focus",
      priority: "medium",
    });
  }

  if (reelsUsageHigh) {
    suggestions.push({
      id: "reels-high",
      agent: "pricing",
      title: "Reels Pricing Surge Active",
      description: "Pricing Agent has made reels more expensive. Consider a quick focus break to reset your attention.",
      action: () => onStartFocus(10),
      actionLabel: "Take 10-min Break",
      priority: "medium",
    });
  }

  // Focus Agent suggestions
  if (balance < 30 && balance > 0) {
    suggestions.push({
      id: "low-balance",
      agent: "focus",
      title: "Low Token Balance",
      description: "Your wallet is running low. Earn tokens back with a focused study session.",
      action: () => onStartFocus(25),
      actionLabel: "Earn Tokens (25 min)",
      priority: "low",
    });
  }

  const activeSuggestions = suggestions.filter((s) => !dismissed.includes(s.id));

  if (activeSuggestions.length === 0) return null;

  const getAgentIcon = (agent: string) => {
    switch (agent) {
      case "guardian":
        return <ShieldAlert className="h-4 w-4" />;
      case "pricing":
        return <TrendingUp className="h-4 w-4" />;
      case "debt-collector":
        return <ShieldAlert className="h-4 w-4 text-destructive" />;
      case "focus":
        return <Clock className="h-4 w-4" />;
      default:
        return <Brain className="h-4 w-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "border-destructive/60 bg-destructive/10 text-destructive";
      case "medium":
        return "border-amber-500/60 bg-amber-500/10 text-amber-700";
      case "low":
        return "border-primary/40 bg-primary/5 text-primary";
      default:
        return "border-border/70 bg-background/60";
    }
  };

  return (
    <div className="space-y-3">
      {activeSuggestions.map((suggestion) => (
        <Card
          key={suggestion.id}
          className={`mw-card-hover animate-fade-in border-l-4 ${getPriorityColor(suggestion.priority)}`}
        >
          <CardContent className="flex items-start gap-3 p-4">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background/60">
              {getAgentIcon(suggestion.agent)}
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold">{suggestion.title}</h4>
                    <Badge
                      variant="outline"
                      className="border-border/50 bg-background/40 text-[0.65rem] uppercase"
                    >
                      {suggestion.agent}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[0.8rem] text-muted-foreground">{suggestion.description}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 shrink-0 p-0 hover:bg-background/60"
                  onClick={() => setDismissed([...dismissed, suggestion.id])}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
              <Button
                size="sm"
                variant={suggestion.priority === "high" ? "default" : "outline"}
                className="text-xs hover-scale"
                onClick={() => {
                  suggestion.action();
                  setDismissed([...dismissed, suggestion.id]);
                }}
              >
                {suggestion.actionLabel}
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
