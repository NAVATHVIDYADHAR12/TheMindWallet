import { Badge } from "@/components/ui/badge";
import { Brain, Clock, ShieldCheck, TrendingUp, Search, Focus } from "lucide-react";

interface AgentStatusProps {
  guardianActive: boolean;
  pricingActive: boolean;
  searchActive: boolean;
  focusActive: boolean;
  debtCollectorActive: boolean;
}

export function AgentStatus({
  guardianActive,
  pricingActive,
  searchActive,
  focusActive,
  debtCollectorActive,
}: AgentStatusProps) {
  const agents = [
    {
      name: "Guardian",
      icon: ShieldCheck,
      active: guardianActive,
      color: "text-emerald-600",
    },
    {
      name: "Pricing",
      icon: TrendingUp,
      active: pricingActive,
      color: "text-amber-600",
    },
    {
      name: "Search",
      icon: Search,
      active: searchActive,
      color: "text-blue-600",
    },
    {
      name: "Focus",
      icon: Focus,
      active: focusActive,
      color: "text-purple-600",
    },
    {
      name: "Debt Collector",
      icon: Brain,
      active: debtCollectorActive,
      color: "text-destructive",
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {agents.map((agent) => {
        const Icon = agent.icon;
        return (
          <Badge
            key={agent.name}
            variant="outline"
            className={`inline-flex items-center gap-1.5 border-border/70 bg-background/60 text-[0.7rem] ${
              agent.active ? agent.color : "text-muted-foreground opacity-50"
            }`}
          >
            <Icon className="h-3 w-3" />
            {agent.name}
            {agent.active && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
              </span>
            )}
          </Badge>
        );
      })}
    </div>
  );
}
