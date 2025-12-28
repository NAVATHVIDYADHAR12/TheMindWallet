import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useLocation } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const authSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type AuthFormValues = z.infer<typeof authSchema>;

const Auth = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const form = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { email: "", password: "" },
  });

  const from = (location.state as any)?.from?.pathname || "/";

  const scenes = [
    {
      id: 0,
      title: "Auto-focus when it matters",
      body: "Agents watch reels and short-form usage, then gently auto-start 10–25 minute focus streaks when you cross your limits.",
    },
    {
      id: 1,
      title: "Turn attention debt into recovery",
      body: "Instead of punishment, MindWallet turns overspending into short repayment tasks with golden streak rewards.",
    },
    {
      id: 2,
      title: "Search without falling into feeds",
      body: "Ask once, get exam-only summaries and resources — no infinite scroll, no recommendations, just what you need.",
    },
  ];

  const [sceneIndex, setSceneIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % scenes.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!loading && user) {
      navigate("/", { replace: true });
    }
  }, [user, loading, navigate]);

  const handleAuth = async (mode: "login" | "signup") => {
    const values = await form.trigger();
    if (!values) return;

    const { email, password } = form.getValues();

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast({ title: "Welcome back", description: "You are now signed in." });
        navigate(from, { replace: true });
      } else {
        const redirectUrl = `${window.location.origin}/`;
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectUrl },
        });
        if (error) throw error;
        toast({
          title: "Account created",
          description: "Check your email if confirmation is required, then continue here.",
        });
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Authentication failed",
        description: error.message ?? "Something went wrong. Please try again.",
      });
    }
  };

  return (
    <AppShell>
      <main className="mx-auto flex max-w-5xl flex-col gap-8 pb-10 pt-6 md:flex-row md:items-stretch">
        <section
          aria-hidden="true"
          className="mw-auth-shell relative flex-1 overflow-hidden rounded-3xl border border-border/60 bg-card/60 p-6 shadow-[0_0_80px_hsl(265_85%_55%/0.4)] animate-fade-in"
        >
          <div className="pointer-events-none absolute inset-0 opacity-80">
            <div className="mw-auth-gradient" />
            <div className="mw-auth-orbit" />
            <div className="mw-auth-glow" />
          </div>
          <div className="relative z-10 flex h-full flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="mw-kpi-label text-xs">Welcome to your MindWallet</p>
              <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
                <span className="mw-gradient-text">Sign up once, let agents remember forever.</span>
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Your login links patterns, automation rules, and gentle focus streaks to you — so every session feels more
                personalised than the last.
              </p>
            </div>

            <div className="relative mt-2 flex-1">
              <div className="mw-auth-scene-shell hover-scale group relative h-full min-h-[180px] max-h-[260px] overflow-hidden rounded-3xl border border-white/10 bg-background/40 p-4 backdrop-blur-xl">
                {scenes.map((scene, idx) => (
                  <article
                    key={scene.id}
                    className={`absolute inset-0 flex flex-col justify-between gap-3 p-2 transition-opacity duration-700 ${
                      idx === sceneIndex ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <div className="space-y-2">
                      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-amber-200">
                        {idx === 0 && "Magenta focus lane"}
                        {idx === 1 && "Golden recovery arc"}
                        {idx === 2 && "Blue search beam"}
                      </p>
                      <h2 className="text-base font-semibold text-foreground">{scene.title}</h2>
                      <p className="text-[0.8rem] text-muted-foreground">{scene.body}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[0.7rem] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-primary">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_18px_hsl(48_96%_62%/0.8)]" />
                        Live mock visual · cycles every few seconds
                      </span>
                      <span className="hidden text-[0.7rem] text-muted-foreground/80 sm:inline">
                        {idx + 1} / {scenes.length}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="auth-heading" className="flex-1 animate-fade-in [animation-delay:80ms]">
          <Card className="mw-card-hover h-full border-primary/30 bg-card/90">
            <CardHeader className="space-y-2 pb-3">
              <CardTitle id="auth-heading" className="text-lg">
                Sign in to MindWallet
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground">
                Create an account or log in so your agents can remember your patterns and automation rules across sessions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid h-9 w-full grid-cols-2 rounded-full bg-secondary/60 p-1 text-[0.8rem]">
                  <TabsTrigger value="login" className="rounded-full">
                    Log in
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="rounded-full">
                    Sign up
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="mt-4 space-y-4">
                  <Form {...form}>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAuth("login");
                      }}
                      className="space-y-3"
                    >
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" autoComplete="email" placeholder="you@example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                autoComplete="current-password"
                                placeholder="••••••••"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full" disabled={loading}>
                        Log in
                      </Button>
                    </form>
                  </Form>
                </TabsContent>

                <TabsContent value="signup" className="mt-4 space-y-4">
                  <Form {...form}>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAuth("signup");
                      }}
                      className="space-y-3"
                    >
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" autoComplete="email" placeholder="you@example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                autoComplete="new-password"
                                placeholder="At least 6 characters"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full" disabled={loading}>
                        Create account
                      </Button>
                    </form>
                  </Form>
                </TabsContent>
              </Tabs>
              <p className="text-[0.78rem] text-muted-foreground">
                For testing, you can sign up with any email you own. In the backend settings you may want to disable email
                confirmation to speed up local testing.
              </p>
            </CardContent>
          </Card>
        </section>
      </main>
    </AppShell>
  );
};

export default Auth;
