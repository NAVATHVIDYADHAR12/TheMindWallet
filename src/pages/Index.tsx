import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/use-toast";
import { Brain, Clock, Focus, Search, ShieldCheck, TrendingDown, TrendingUp, PlayCircle } from "lucide-react";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { AIChat } from "@/components/chat/AIChat";
import { AgentSuggestions } from "@/components/agents/AgentSuggestions";
import { AgentStatus } from "@/components/agents/AgentStatus";
import { AgentActivity } from "@/components/agents/AgentActivity";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { firecrawlApi } from "@/lib/api/firecrawl";

const DAILY_BUDGET = 100;

const mockDailyUsage = [
  { day: "Mon", minutes: 210, target: 180 },
  { day: "Tue", minutes: 185, target: 180 },
  { day: "Wed", minutes: 160, target: 180 },
  { day: "Thu", minutes: 175, target: 180 },
  { day: "Fri", minutes: 220, target: 180 },
  { day: "Sat", minutes: 240, target: 200 },
  { day: "Sun", minutes: 150, target: 180 },
];

const mockTodaySessions = [
  { app: "Reels", category: "reels" as const, minutes: 32, timeOfDay: "late-night", opens: 6 },
  { app: "Instagram", category: "social" as const, minutes: 24, timeOfDay: "evening", opens: 4 },
  { app: "YouTube", category: "social" as const, minutes: 40, timeOfDay: "afternoon", opens: 3 },
  { app: "DSA Course", category: "learning" as const, minutes: 65, timeOfDay: "morning", opens: 2 },
  { app: "Game", category: "games" as const, minutes: 28, timeOfDay: "night", opens: 3 },
];

const baseTokenCosts: Record<string, number> = {
  reels: 5,
  social: 4,
  games: 3,
  learning: 1,
};

type GuardianAlert = {
  id: string;
  type: "warning" | "suggestion" | "pricing";
  title: string;
  description: string;
};

type SearchResult = {
  id: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  source: string;
  url?: string;
  kind: "video" | "article";
  difficulty: "beginner" | "intermediate" | "advanced";
};

type AutomationRule = {
  id: string;
  name: string;
  trigger_kind: string;
  threshold_tokens: number | null;
  focus_duration_minutes: number | null;
  alert_only: boolean;
  is_active: boolean;
  auto_start_focus: boolean;
};

const Index = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  const [focusSecondsLeft, setFocusSecondsLeft] = useState(0);
  const [isFocusing, setIsFocusing] = useState(false);
  const [focusStreak, setFocusStreak] = useState(3);
  const [earnedTokens, setEarnedTokens] = useState(18);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isResearchLoading, setIsResearchLoading] = useState(false);
  const [researchJustUpdated, setResearchJustUpdated] = useState(false);
  const [contentFilter, setContentFilter] = useState<"all" | "videos" | "articles">("all");
  const [recencyFilter, setRecencyFilter] = useState<"any" | "day" | "week" | "month" | "year">("week");
  const [difficultyFilter, setDifficultyFilter] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [researchHistory, setResearchHistory] = useState<
    {
      id: string;
      query: string;
      createdAt: string;
      results: SearchResult[];
      contentFilter: "all" | "videos" | "articles";
      recencyFilter: "any" | "day" | "week" | "month" | "year";
      difficultyFilter: "beginner" | "intermediate" | "advanced";
    }[]
  >([]);
  const [lastManualSearchCost] = useState(14);
  const triggeredRulesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth", { replace: true });
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!researchJustUpdated) return;

    const id = window.setTimeout(() => {
      setResearchJustUpdated(false);
    }, 4000);

    return () => window.clearTimeout(id);
  }, [researchJustUpdated]);

  useEffect(() => {
    if (!isFocusing || focusSecondsLeft <= 0) return;

    const id = window.setInterval(() => {
      setFocusSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsFocusing(false);
          const reward = 10;
          setEarnedTokens((t) => t + reward);
          setFocusStreak((s) => Math.min(s + 1, 30));
          toast({
            title: "Focus session complete",
            description: `You earned ${reward} attention tokens and strengthened your streak.`,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [focusSecondsLeft, isFocusing, toast]);


  const pricingView = useMemo(() => {
    return mockTodaySessions.map((session) => {
      const base = baseTokenCosts[session.category];
      let multiplier = 1;
      const reasons: string[] = [];

      if (session.timeOfDay === "late-night" || session.timeOfDay === "night") {
        multiplier += 0.5;
        reasons.push("Late-night surge pricing");
      }
      if (session.minutes > 30) {
        multiplier += 0.25;
        reasons.push("Long continuous session");
      }
      if (session.opens >= 4) {
        multiplier += 0.25;
        reasons.push("Frequent reopening");
      }

      const effectiveCost = Math.round(base * multiplier * 10) / 10;
      const tokensSpent = Math.round(effectiveCost * session.minutes);

      return {
        ...session,
        base,
        multiplier,
        effectiveCost,
        tokensSpent,
        reasons,
      };
    });
  }, []);

  const tokensSpentToday = useMemo(
    () => pricingView.reduce((sum, p) => sum + p.tokensSpent, 0),
    [pricingView],
  );

  const balance = DAILY_BUDGET + earnedTokens - tokensSpentToday;
  const inDebt = balance < 0;

  const topApp = useMemo(
    () => pricingView.slice().sort((a, b) => b.tokensSpent - a.tokensSpent)[0],
    [pricingView],
  );

  const guardianAlerts: GuardianAlert[] = useMemo(() => {
    const alerts: GuardianAlert[] = [];
    const totalLateNight = pricingView
      .filter((s) => s.timeOfDay === "late-night" || s.timeOfDay === "night")
      .reduce((m, s) => m + s.minutes, 0);

    if (totalLateNight >= 20) {
      alerts.push({
        id: "late-night",
        type: "warning",
        title: "Late-night usage is taxing your exam focus",
        description: "Your wallet is spending extra tokens at night. Consider moving revision earlier in the day.",
      });
    }

    const rapidSwitchingApps = pricingView.filter((s) => s.opens >= 4 && s.minutes < 20);
    if (rapidSwitchingApps.length) {
      alerts.push({
        id: "rapid-switch",
        type: "suggestion",
        title: "Rapid app switching detected",
        description:
          "Short, frequent visits often mean micro-distractions. A 15 minute focus block could stabilise your attention.",
      });
    }

    if (topApp && topApp.category === "reels") {
      alerts.push({
        id: "reels-pricing",
        type: "pricing",
        title: "Reels are currently your most expensive app",
        description:
          "The pricing agent has increased reel costs so that quick checks feel expensive, nudging you toward your exam goal.",
      });
    }

    return alerts;
  }, [pricingView, topApp]);

  const dailyMinutes =
    mockDailyUsage.reduce((sum, d) => sum + d.minutes, 0) / (mockDailyUsage.length || 1);

  const handleStartFocus = (durationMinutes: number) => {
    if (isFocusing) return;
    setFocusSecondsLeft(durationMinutes * 60);
    setIsFocusing(true);
    toast({
      title: "Focus mode started",
      description: `${durationMinutes} minutes protected for your exam preparation.`,
    });
  };

  const handleRunSearch = async (overrideQuery?: string) => {
    const raw = (overrideQuery ?? searchQuery).trim();
    if (!raw) return;

    setResearchJustUpdated(false);

    const difficultyHint =
      difficultyFilter === "beginner"
        ? "for absolute beginners"
        : difficultyFilter === "intermediate"
          ? "for intermediate exam prep"
          : "for advanced exam practice";

    const query = `${raw} ${difficultyHint}`;
    setSearchQuery(raw);
    setIsResearchLoading(true);
    setSearchResults([]);

    const tbsMap: Record<typeof recencyFilter, string | undefined> = {
      any: undefined,
      day: "qdr:d",
      week: "qdr:w",
      month: "qdr:m",
      year: "qdr:y",
    };

    try {
      const { success, error, data } = await firecrawlApi.search(query, {
        limit: 9,
        tbs: tbsMap[recencyFilter],
        videosOnly: contentFilter === "videos",
      });

      if (!success || !data) {
        toast({
          variant: "destructive",
          title: "Research failed",
          description: error || "The research agent couldn't fetch results. Try again in a moment.",
        });
        return;
      }

      const mapped: SearchResult[] = data
        .map((item, index) => {
          const url = item.url;
          let host = "web";
          let isYouTube = false;
          try {
            if (url) {
              const parsed = new URL(url);
              host = parsed.hostname.replace(/^www\./, "");
              isYouTube = /youtube\.com|youtu\.be/.test(host);
            }
          } catch {
            // ignore
          }

          if (contentFilter === "articles" && isYouTube) return null;

          const title = item.title || (url ? url : `Result ${index + 1}`);
          const summary =
            item.description ||
            (item.markdown ? `${item.markdown.slice(0, 220)}${item.markdown.length > 220 ? "…" : ""}` : "Agent found a relevant resource.");

          const estimatedMinutes = isYouTube ? 8 : 6;

          return {
            id: url || String(index),
            title,
            summary,
            estimatedMinutes,
            source: isYouTube ? "YouTube video" : host,
            url,
            kind: isYouTube ? "video" : "article",
            difficulty: difficultyFilter,
          } as SearchResult;
        })
        .filter((r): r is SearchResult => r !== null);

      setSearchResults(mapped);
      setResearchHistory((prev) => [
        {
          id: `${Date.now()}`,
          query: raw,
          createdAt: new Date().toISOString(),
          results: mapped,
          contentFilter,
          recencyFilter,
          difficultyFilter,
        },
        ...prev,
      ].slice(0, 5));

      toast({
        title: "Research digest ready",
        description: "Your agent fetched distraction-free videos and articles for you.",
      });
      setResearchJustUpdated(true);
    } catch (error) {
      console.error("firecrawl research error", error);
      toast({
        variant: "destructive",
        title: "Research error",
        description: "Something went wrong while fetching results.",
      });
    } finally {
      setIsResearchLoading(false);
    }
  };

  const effectiveAgentCost = 3;
  const manualVsAgentSavings = lastManualSearchCost - effectiveAgentCost;

  const insightMessage = useMemo(() => {
    const minutesOnReels = pricingView.find((s) => s.category === "reels")?.minutes ?? 0;
    const totalMinutes = pricingView.reduce((s, p) => s + p.minutes, 0);
    const savedFromLearning = pricingView
      .filter((p) => p.category === "learning")
      .reduce((s, p) => s + p.minutes * (baseTokenCosts.reels - baseTokenCosts.learning), 0);

    return {
      title: "Today’s gentle reflection",
      body: `You spent ${minutesOnReels} minutes in reels-like apps and ${Math.round(
        totalMinutes,
      )} minutes on-screen overall. That’s roughly ${Math.round(
        totalMinutes / 60,
      )} lecture(s). By choosing learning apps, you saved about ${savedFromLearning} attention tokens for your exam goal.`,
    };
  }, [pricingView]);

  const focusProgress = focusSecondsLeft > 0 ? 100 - (focusSecondsLeft / (25 * 60)) * 100 : 0;

  const reelsTokens = pricingView.find((s) => s.category === "reels")?.tokensSpent ?? 0;

  const [automationRules, setAutomationRules] = useState<AutomationRule[]>([]);

  useEffect(() => {
    if (!user) return;

    const loadRules = async () => {
      const { data, error } = await supabase
        .from("automation_rules")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_active", true);

      if (!error && data) {
        setAutomationRules(data as AutomationRule[]);
      }
    };

    loadRules();
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const today = new Date().toISOString().slice(0, 10);

    const upsertTodayUsage = async () => {
      const { data } = await supabase
        .from("usage_history")
        .select("id")
        .eq("user_id", user.id)
        .eq("activity_date", today)
        .maybeSingle();

      if (!data) {
        await supabase.from("usage_history").insert({
          user_id: user.id,
          activity_date: today,
          category: "reels",
          tokens_used: reelsTokens,
          focus_minutes: Math.round(dailyMinutes),
          attention_debt_tokens: Math.max(0, -balance),
        });
      }
    };

    upsertTodayUsage();
  }, [user, reelsTokens, dailyMinutes, balance]);

  useEffect(() => {
    if (!user || automationRules.length === 0) return;

    automationRules.forEach((rule) => {
      if (triggeredRulesRef.current.has(rule.id)) return;

      if (rule.trigger_kind === "reels_usage" && reelsTokens > (rule.threshold_tokens ?? 0)) {
        triggeredRulesRef.current.add(rule.id);

        if (rule.auto_start_focus) {
          handleStartFocus(rule.focus_duration_minutes ?? 10);
          toast({
            title: "Auto-focus started",
            description: rule.name,
          });
        } else {
          const suggestedQuery =
            topApp?.app && topApp.category === "reels"
              ? `Better exam-focused alternatives to ${topApp.app} for my current subject`
              : "Best focused alternatives to reels-like apps for my exam prep";

          setSearchQuery(suggestedQuery);
          void handleRunSearch(suggestedQuery);

          toast({
            title: "Research digest instead of reels",
            description: rule.name,
          });
        }
      }

      if (rule.trigger_kind === "attention_debt" && inDebt) {
        triggeredRulesRef.current.add(rule.id);
        toast({
          variant: "destructive",
          title: "Attention debt alert",
          description: rule.name,
        });
      }
    });
  }, [user, automationRules, reelsTokens, inDebt, handleStartFocus, toast, topApp, handleRunSearch, setSearchQuery]);


  return (
    <AppShell>
      <section aria-labelledby="mindwallet-dashboard" className="space-y-5 animate-fade-in">
        <header className="grid gap-4 md:grid-cols-[minmax(0,1.8fr)_minmax(0,1.2fr)] lg:items-stretch">
          <Card className="mw-hero-shell mw-pointer-parallax border-primary/10 bg-card/90">
            <div className="mw-grid-overlay" aria-hidden="true" />
            <CardHeader className="relative z-10 flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between sm:pb-4">
              <div className="space-y-2">
                <p className="mw-kpi-label">Dashboard</p>
                <CardTitle id="mindwallet-dashboard" className="text-balance text-2xl font-semibold sm:text-3xl">
                  <span className="mw-title-shadow">Treat your attention like exam money.</span>
                </CardTitle>
                <CardDescription className="max-w-xl text-sm text-muted-foreground">
                  MindWallet&apos;s agents quietly price distraction, assign recovery, and automate searching so you stay aligned with
                  your exam goal.
                </CardDescription>
              </div>
              <div className="flex flex-col items-start gap-3 sm:items-end">
                <span className="mw-attention-pill text-[0.7rem] uppercase tracking-[0.16em]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Guardian · Pricing · Search · Recovery
                  </span>
                </span>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <Brain className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Automation &gt; willpower · Built for exam prep streaks</span>
                </div>
                <AgentStatus
                  guardianActive={guardianAlerts.length > 0}
                  pricingActive={true}
                  searchActive={searchResults.length > 0}
                  focusActive={isFocusing}
                  debtCollectorActive={inDebt}
                />
              </div>
            </CardHeader>
            <CardContent className="relative z-10 grid gap-4 pb-5 sm:grid-cols-3 sm:pb-6">
              <div className="mw-card-hover flex flex-col gap-2 px-4 py-3 animate-fade-in">
                <span className="mw-kpi-label">Today&apos;s attention wallet</span>
                <p className="mw-kpi-value flex items-baseline gap-1">
                  {Math.max(balance, 0)}
                  <span className="text-xs font-normal text-muted-foreground">tokens left</span>
                </p>
                <Progress value={Math.max(0, Math.min(100, (balance / DAILY_BUDGET) * 100))} className="h-1.5" />
                <p className="text-[0.72rem] text-muted-foreground">
                  Budget {DAILY_BUDGET} · Spent {tokensSpentToday} · Earned {earnedTokens}
                </p>
              </div>
              <div className="mw-card-hover flex flex-col gap-2 px-4 py-3 animate-fade-in [animation-delay:80ms]">
                <span className="mw-kpi-label">Weekly average screen time</span>
                <p className="mw-kpi-value flex items-center gap-1">
                  {Math.round(dailyMinutes)}
                  <span className="text-xs font-normal text-muted-foreground">min / day</span>
                </p>
                <div className="flex items-center gap-2 text-xs text-emerald-600">
                  <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Down 8% vs last week (mock)</span>
                </div>
              </div>
              <div className="mw-card-hover flex flex-col gap-2 px-4 py-3 animate-fade-in [animation-delay:140ms]">
                <span className="mw-kpi-label">Focus streak</span>
                <p className="mw-kpi-value flex items-center gap-2">
                  {focusStreak}
                  <Badge
                    variant="outline"
                    className="border-primary/30 bg-primary/5 text-[0.7rem] font-medium uppercase tracking-[0.14em]"
                  >
                    gentle decay
                  </Badge>
                </p>
                <p className="text-[0.72rem] text-muted-foreground">
                  Missing a day softens the streak instead of resetting it, so you can always restart.
                </p>
              </div>
              <div className="sm:col-span-3 mt-1 flex flex-col gap-2 px-4 pb-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[0.78rem] text-muted-foreground">
                  Want the full breakdown? Open your dedicated <span className="font-medium text-foreground">Screen Time Monitoring</span> view.
                </p>
                <Button
                  asChild
                  size="sm"
                  className="group relative mt-1 inline-flex items-center justify-center overflow-hidden rounded-2xl bg-primary px-7 py-2.5 text-[0.8rem] font-semibold uppercase tracking-[0.12em] text-primary-foreground shadow-[0_0_24px_-6px_hsl(var(--primary))] transition hover:shadow-[0_0_40px_-4px_hsl(var(--primary))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2"
                >
                  <a href="/screen-time">
                    <span className="relative flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Open Screen Time Monitoring
                    </span>
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="mw-card-hover flex flex-col justify-between animate-fade-in [animation-delay:120ms]">
            <CardHeader className="pb-3">
              <p className="mw-kpi-label">Attention Guardian</p>
              <CardTitle className="text-base">Proactive protection, not punishment</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                The guardian scans your day for risky patterns and nudges you before distraction becomes expensive.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {guardianAlerts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No alerts right now. Your attention usage is calm and exam-aligned.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {guardianAlerts.map((alert) => (
                    <li key={alert.id} className="flex gap-2">
                      <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-secondary/80">
                        {alert.type === "warning" && <TrendingUp className="h-3 w-3 text-amber-500" aria-hidden="true" />}
                        {alert.type === "suggestion" && <Focus className="h-3 w-3 text-primary" aria-hidden="true" />}
                        {alert.type === "pricing" && <Clock className="h-3 w-3 text-accent" aria-hidden="true" />}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{alert.title}</p>
                        <p className="text-[0.74rem] text-muted-foreground">{alert.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </header>

        <section className="animate-fade-in">
          <AgentSuggestions
            inDebt={inDebt}
            balance={balance}
            reelsUsageHigh={reelsTokens > 100}
            lateNightUsage={pricingView.filter((s) => s.timeOfDay === "late-night").length > 0}
            onStartFocus={handleStartFocus}
          />
        </section>

        <section className="grid gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)] lg:items-start">
          <Card className="mw-card-hover h-full animate-fade-in">
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="mw-kpi-label">Screen time trend</p>
                <CardTitle className="text-base">This week vs your personal target</CardTitle>
              </div>
              <Badge
                variant="outline"
                className="border-border/70 bg-background/40 text-[0.7rem] uppercase tracking-[0.12em]"
              >
                mock data · explainable logic
              </Badge>
            </CardHeader>
            <CardContent className="h-[220px] sm:h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mockDailyUsage} margin={{ left: -16, right: 0, top: 10, bottom: 0 }}>
                  <CartesianGrid stroke="hsl(210 24% 90% / 0.9)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke="hsl(215 15% 40%)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="hsl(215 15% 40%)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v}`}
                    width={32}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      background: "hsl(0 0% 100% / 0.98)",
                      borderRadius: 12,
                      border: "1px solid hsl(210 24% 90% / 0.9)",
                      padding: 10,
                    }}
                    labelStyle={{ color: "hsl(222 47% 18%)", fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="minutes"
                    stroke="hsl(171 77% 42%)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                    name="Actual"
                  />
                  <Line
                    type="monotone"
                    dataKey="target"
                    stroke="hsl(215 15% 60%)"
                    strokeWidth={1.4}
                    strokeDasharray="4 3"
                    dot={false}
                    name="Target"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="mw-card-hover h-full animate-fade-in [animation-delay:80ms]">
            <CardHeader className="pb-3">
              <p className="mw-kpi-label">Dopamine Pricing Agent</p>
              <CardTitle className="text-base">Dynamic cost per app</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                High-friction apps become more expensive when they threaten your exam focus. Learning apps stay cheap.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="mw-soft-scroll max-h-56 space-y-2 overflow-y-auto pr-1 text-sm">
                {pricingView.map((p) => (
                  <div
                    key={p.app}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/70 bg-background/60 px-3 py-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{p.app}</span>
                        <Badge
                          variant="outline"
                          className="border-border/70 bg-background/60 text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground"
                        >
                          {p.category}
                        </Badge>
                      </div>
                      <p className="text-[0.76rem] text-muted-foreground">
                        Base {p.base} tokens/min → now {p.effectiveCost} tokens/min · {p.minutes} min today
                      </p>
                      {p.reasons.length > 0 && (
                        <p className="text-[0.7rem] text-amber-600">{p.reasons.join(" · ")}</p>
                      )}
                    </div>
                    <div className="text-right text-[0.8rem]">
                      <p className="font-semibold">-{p.tokensSpent}</p>
                      <p className="text-[0.7rem] text-muted-foreground">tokens spent</p>
                    </div>
                  </div>
                ))}
              </div>

              {topApp && (
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-background/60 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <TrendingUp className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                    <span>
                      Today&apos;s top attention sink is <span className="font-medium text-foreground">{topApp.app}</span>.
                    </span>
                  </div>
                  <span className="text-[0.7rem] text-muted-foreground">
                    Pricing is intentionally higher here to make every open feel &quot;expensive&quot;.
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1.3fr)]">
          <Card className="mw-card-hover animate-fade-in">
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="mw-kpi-label">Distraction-Free Research Agent</p>
                <CardTitle className="text-base">Ask the agent instead of opening a browser</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  The agent consumes the internet on your behalf, so you don&apos;t have to see feeds, ads or comments.
                </CardDescription>
              </div>
              <div className="flex flex-col items-end gap-1 text-[0.7rem]">
                <Badge
                  variant="outline"
                  className={`border-primary/40 px-2.5 py-1 ${
                    researchJustUpdated
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-background/70 text-muted-foreground"
                  }`}
                >
                  {researchJustUpdated ? "New digest ready" : "Research idle"}
                </Badge>
                <span className="text-[0.68rem] text-muted-foreground">Costs fewer tokens than manual search</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleRunSearch();
                    }}
                    placeholder="e.g. Best DSA arrays tutorial for placements"
                    className="h-10 w-full rounded-xl border border-border/80 bg-background/80 pl-9 pr-3 text-sm outline-none ring-0 transition-[border-color,box-shadow] focus-visible:border-primary focus-visible:mw-focus-ring"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="mt-1 h-10 px-4 text-xs font-semibold uppercase tracking-[0.16em] hover-scale"
                  onClick={() => void handleRunSearch()}
                  disabled={isResearchLoading}
                >
                  <Search className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  {isResearchLoading ? "Researching…" : "Run Agent"}
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[0.72rem] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/60 px-3 py-1">
                  <Clock className="h-3 w-3 text-primary" aria-hidden="true" />
                  <span>Manual search (est.): {lastManualSearchCost} tokens</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-primary">
                  <TrendingDown className="h-3 w-3" aria-hidden="true" />
                  <span>
                    Agent research: {effectiveAgentCost} tokens · saves {manualVsAgentSavings} tokens
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[0.7rem] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/60 px-3 py-1">
                  <span className="font-medium text-foreground">Type</span>
                  <button
                    type="button"
                    onClick={() => setContentFilter("all")}
                    className={`rounded-full px-2 py-0.5 text-[0.68rem] transition-colors ${
                      contentFilter === "all" ? "bg-primary text-primary-foreground" : "bg-background/60"
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setContentFilter("videos")}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] transition-colors ${
                      contentFilter === "videos" ? "bg-primary text-primary-foreground" : "bg-background/60"
                    }`}
                  >
                    <PlayCircle className="h-3 w-3" aria-hidden="true" />
                    Videos
                  </button>
                  <button
                    type="button"
                    onClick={() => setContentFilter("articles")}
                    className={`rounded-full px-2 py-0.5 text-[0.68rem] transition-colors ${
                      contentFilter === "articles" ? "bg-primary text-primary-foreground" : "bg-background/60"
                    }`}
                  >
                    Articles
                  </button>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/60 px-3 py-1">
                  <span className="font-medium text-foreground">Freshness</span>
                  {([
                    ["any", "Any time"],
                    ["day", "24h"],
                    ["week", "Week"],
                    ["month", "Month"],
                    ["year", "Year"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRecencyFilter(value)}
                      className={`rounded-full px-2 py-0.5 text-[0.68rem] transition-colors ${
                        recencyFilter === value ? "bg-primary text-primary-foreground" : "bg-background/60"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/60 px-3 py-1">
                  <span className="font-medium text-foreground">Difficulty</span>
                  {([
                    ["beginner", "Beginner"],
                    ["intermediate", "Intermediate"],
                    ["advanced", "Advanced"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setDifficultyFilter(value)}
                      className={`rounded-full px-2 py-0.5 text-[0.68rem] transition-colors ${
                        difficultyFilter === value ? "bg-primary text-primary-foreground" : "bg-background/60"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </span>
              </div>

              <div className="flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:gap-3">
                {searchResults.length === 0 ? (
                  <div className="md:col-span-3 text-xs text-muted-foreground">
                    Try asking for an explanation, a topic summary, or the best resource for a chapter you&apos;re revising.
                  </div>
                ) : (
                  searchResults.map((r) => (
                    <div
                      key={r.id}
                      className={`mw-card-hover flex min-w-[220px] flex-col justify-between rounded-2xl border border-border/70 bg-background/60/80 px-3 py-3 text-sm shadow-sm backdrop-blur-sm transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg animate-fade-in md:min-w-0 ${
                        researchJustUpdated ? "pulse" : ""
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold leading-snug">{r.title}</h3>
                          <span className="inline-flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-[0.65rem] text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            {r.kind === "video" ? "Video" : "Article"}
                          </span>
                        </div>
                        <p className="text-[0.76rem] text-muted-foreground">{r.summary}</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[0.7rem] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          ~{r.estimatedMinutes} min
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-[0.65rem]">
                          {r.difficulty}
                        </span>
                      </div>
                      {r.url && (
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex text-[0.7rem] font-medium text-primary hover:underline"
                        >
                          Open resource in new tab
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>

              {researchHistory.length > 0 && (
                <div className="mt-2 space-y-1 text-[0.7rem] text-muted-foreground">
                  <p className="font-medium">Recent research sessions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {researchHistory.map((session) => (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery(session.query);
                          setSearchResults(session.results);
                          setContentFilter(session.contentFilter);
                          setRecencyFilter(session.recencyFilter);
                          setDifficultyFilter(session.difficultyFilter);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/60 px-2.5 py-0.5 text-[0.68rem] hover:bg-background/80"
                      >
                        <span className="max-w-[140px] truncate">{session.query}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <AIChat
            currentState={{
              balance,
              tokensSpent: tokensSpentToday,
              earnedTokens,
              focusStreak,
              inDebt,
              reelsTokens,
            }}
            onStartFocus={handleStartFocus}
            onRunSearch={(query) => {
              setSearchQuery(query);
              void handleRunSearch(query);
            }}
            onNavigate={(path) => navigate(path)}
            onSetReminder={(minutes, message) => {
              toast({
                title: "Reminder set",
                description: `I'll notify you in ${minutes} minutes: ${message}`,
              });
            }}
            onShowAnalytics={(type) => {
              toast({
                title: `${type} analytics`,
                description: "View detailed breakdown in Screen Time Monitoring",
              });
            }}
          />
          
          <AgentActivity
            tokensSpent={tokensSpentToday}
            earnedTokens={earnedTokens}
            focusStreak={focusStreak}
            guardianAlerts={guardianAlerts.length}
          />
        </section>
      </section>
    </AppShell>
  );
};

export default Index;
