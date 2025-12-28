import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, Clock, Focus, Search, ShieldCheck, TrendingDown, TrendingUp, ArrowLeft, Sparkles } from "lucide-react";
import { AutomationRules } from "@/components/automation/AutomationRules";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const ScreenTime = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth", { replace: true });
    }
  }, [loading, user, navigate]);

  return (
    <AppShell>
      <section className="space-y-6 animate-fade-in">
        <header className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)] lg:items-stretch">
          <Card className="mw-hero-shell mw-pointer-parallax border-primary/20 bg-card/90">
            <div className="mw-grid-overlay" aria-hidden="true" />
            <CardHeader className="relative z-10 space-y-3 pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-3">
                  <p className="mw-kpi-label">Screen time monitoring</p>
                  <CardTitle className="text-balance text-2xl font-semibold sm:text-3xl">
                    <span className="mw-title-screen">See how MindWallet protects your attention in real time.</span>
                  </CardTitle>
                  <CardDescription className="max-w-2xl text-sm text-muted-foreground">
                    This view focuses on your screen time and how each autonomous agent—Guardian, Pricing, Search, Debt and
                    Reflection—works together to reduce distraction and keep you in exam mode.
                  </CardDescription>
                </div>
                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigate("/")}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-border/70 bg-background/60 px-3 py-1.5 text-[0.75rem] font-medium text-foreground hover:bg-background/80"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Back to wallet
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigate("/manage-screen-time")}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-primary to-accent px-3 py-1.5 text-[0.75rem] font-medium text-primary-foreground shadow-lg hover:shadow-primary/30 transition-shadow"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Manage Screen Time
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative z-10 grid gap-4 pb-5 sm:grid-cols-3 sm:pb-6">
              <div className="mw-card-hover flex flex-col gap-1.5 px-4 py-3 animate-fade-in">
                <span className="mw-kpi-label">Guardian</span>
                <p className="text-sm font-medium">Predicts distraction before it starts</p>
                <p className="text-[0.78rem] text-muted-foreground">
                  Watches for late-night usage, rapid switching and long scroll sessions, then nudges you back toward focus.
                </p>
              </div>
              <div className="mw-card-hover flex flex-col gap-1.5 px-4 py-3 animate-fade-in [animation-delay:80ms]">
                <span className="mw-kpi-label">Dynamic pricing</span>
                <p className="text-sm font-medium">Makes distraction feel expensive</p>
                <p className="text-[0.78rem] text-muted-foreground">
                  Reels and similar apps surge in token cost when behaviour gets risky, while learning apps stay cheap.
                </p>
              </div>
              <div className="mw-card-hover flex flex-col gap-1.5 px-4 py-3 animate-fade-in [animation-delay:140ms]">
                <span className="mw-kpi-label">Recovery & reflection</span>
                <p className="text-sm font-medium">Teaches balance, not punishment</p>
                <p className="text-[0.78rem] text-muted-foreground">
                  Debt triggers short focus tasks and gentle reflections so you recover attention without guilt.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="mw-card-hover flex flex-col justify-between animate-fade-in [animation-delay:120ms]">
            <CardHeader className="pb-3">
              <p className="mw-kpi-label">Why a separate monitoring view?</p>
              <CardTitle className="text-base">Wallet for currency, monitor for behaviour</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                The wallet page keeps your token balance simple. This screen goes deeper into how time is spent and saved.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground">
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>
                  Use this page when you want to explain MindWallet&apos;s behaviour-change logic to judges, parents or mentors.
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Brain className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>
                  All data here is mock, but every rule—pricing, alerts, recovery, search—is wired exactly as in the wallet
                  dashboard.
                </span>
              </p>
              <Badge variant="outline" className="mt-2 border-primary/40 bg-primary/10 text-[0.68rem]">
                Optimised for demo explanations
              </Badge>
            </CardContent>
          </Card>
        </header>

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)]">
          <Card className="mw-card-hover animate-fade-in">
            <CardHeader className="pb-3">
              <p className="mw-kpi-label">How the Guardian & Pricing agents watch your day</p>
              <CardTitle className="text-base">Risk conditions MindWallet tracks</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Tabs defaultValue="guardian" className="w-full">
                <TabsList className="grid h-9 w-full grid-cols-3 rounded-full bg-secondary/60 p-1 text-[0.75rem]">
                  <TabsTrigger value="guardian" className="rounded-full px-2">
                    <TrendingUp className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Guardian
                  </TabsTrigger>
                  <TabsTrigger value="pricing" className="rounded-full px-2">
                    <Clock className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Pricing
                  </TabsTrigger>
                  <TabsTrigger value="search" className="rounded-full px-2">
                    <Search className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Search
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="guardian" className="mt-3 space-y-2">
                  <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="font-medium">1 · Late-night usage</p>
                    <p className="text-[0.8rem] text-muted-foreground">
                      When sessions cluster around night hours, MindWallet adds Guardian alerts and increases app cost to protect
                      next-day focus.
                    </p>
                  </div>
                  <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="font-medium">2 · Rapid app switching</p>
                    <p className="text-[0.8rem] text-muted-foreground">
                      Many short, frequent opens of the same apps are treated as micro-distractions. The Guardian suggests short
                      focus blocks instead.
                    </p>
                  </div>
                  <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="font-medium">3 · Long continuous scroll</p>
                    <p className="text-[0.8rem] text-muted-foreground">
                      Long uninterrupted sessions in reels-like apps trigger warnings and higher prices so &quot;just one more&quot; feels
                      expensive.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="pricing" className="mt-3 space-y-2">
                  <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="font-medium">Base cost per category</p>
                    <p className="text-[0.8rem] text-muted-foreground">
                      Reels: 5 · Social: 4 · Games: 3 · Learning: 1 token/min. These base values are used in both the wallet and
                      monitoring views.
                    </p>
                  </div>
                  <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="font-medium">Context multipliers</p>
                    <p className="text-[0.8rem] text-muted-foreground">
                      Late-night, long sessions and frequent opens add multipliers so the same app can be cheap or expensive based
                      on how you use it.
                    </p>
                  </div>
                  <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="font-medium">Behavioural goal</p>
                    <p className="text-[0.8rem] text-muted-foreground">
                      Instead of blocking, pricing quietly pushes attention toward learning apps and focus sessions.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="search" className="mt-3 space-y-2">
                  <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="font-medium">Replacing browsing with automation</p>
                    <p className="text-[0.8rem] text-muted-foreground">
                      When you type into the Distraction-Free Search Agent, it fetches results and summaries without ever opening
                      a feed.
                    </p>
                  </div>
                  <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="font-medium">Cheaper than manual search</p>
                    <p className="text-[0.8rem] text-muted-foreground">
                      Manual searching is priced higher in tokens; the agent path is intentionally cheaper to nudge better
                      behaviour.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card className="mw-card-hover animate-fade-in [animation-delay:80ms]">
            <CardHeader className="pb-3">
              <p className="mw-kpi-label">Recovery, focus & reflection</p>
              <CardTitle className="text-base">What happens after you overspend attention?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                <p className="font-medium">Attention debt state</p>
                <p className="text-[0.8rem] text-muted-foreground">
                  When your token balance drops below zero, MindWallet flags you as in debt instead of instantly blocking apps.
                </p>
              </div>
              <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                <p className="font-medium">Focus repayment tasks</p>
                <p className="text-[0.8rem] text-muted-foreground">
                  The Debt Collector agent recommends a 10–25 minute focus session. Completing it restores balance and unlocks
                  high-cost apps.
                </p>
              </div>
              <div className="space-y-1 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5">
                <p className="font-medium">Supportive daily reflection</p>
                <p className="text-[0.8rem] text-muted-foreground">
                  At the end of the day, the Reflection agent translates minutes and tokens into simple stories: lectures lost,
                  time saved, and better choices made.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)]">
          <Card className="mw-card-hover animate-fade-in">
            <CardHeader className="pb-3">
              <p className="mw-kpi-label">How to demo this page</p>
              <CardTitle className="text-base">Suggested 60–90 second script</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-[0.82rem] text-muted-foreground">
              <p>
                1. Start from the wallet dashboard to show daily tokens. Then click into this monitoring view and say: &quot;Now I
                want to explain how we actually reduce screen time.&quot;
              </p>
              <p>
                2. Walk through Guardian and Pricing tabs to show how risky behaviour becomes more expensive while learning stays
                cheap.
              </p>
              <p>
                3. Highlight the recovery section and explain that overspending leads to focus tasks, not punishment.
              </p>
              <p>
                4. Close by connecting this back to exam goals: &quot;MindWallet doesn&apos;t just show time. It shapes behaviour around
                the exam target.&quot;
              </p>
            </CardContent>
          </Card>

          <Card className="mw-card-hover animate-fade-in [animation-delay:80ms]">
            <CardHeader className="pb-3">
              <p className="mw-kpi-label">Where this data comes from</p>
              <CardTitle className="text-base">Mocked now, ready for real tracking later</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-[0.82rem] text-muted-foreground">
              <p>
                All numbers shown here are generated from the same mock sessions and token rules as the main dashboard. In a full
                build, they would be driven by real app usage from the device.
              </p>
              <p>
                This separation—wallet for currency, monitor for logic—makes it easier to upgrade the data layer later without
                rebuilding the UX.
              </p>
              <p>
                You can mention this explicitly in a hackathon Q&amp;A: &quot;We already modelled the full attention economy and
                agents—hooking into real usage is the next engineering step.&quot;
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="animate-fade-in [animation-delay:120ms]">
          <AutomationRules />
        </section>
      </section>
    </AppShell>
  );
};

export default ScreenTime;
