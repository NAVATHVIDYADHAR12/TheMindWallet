import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Brain, PlusCircle } from "lucide-react";

interface AutomationRule {
  id: string;
  name: string;
  description: string | null;
  trigger_kind: string;
  threshold_tokens: number | null;
  threshold_minutes: number | null;
  auto_start_focus: boolean;
  focus_duration_minutes: number | null;
  alert_only: boolean;
  is_active: boolean;
}

export function AutomationRules() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [type, setType] = useState<"reels_usage" | "attention_debt">("reels_usage");
  const [threshold, setThreshold] = useState("50");
  const [duration, setDuration] = useState("10");
  const [convertToResearch, setConvertToResearch] = useState(false);

  useEffect(() => {
    if (!user) return;

    const loadRules = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("automation_rules")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error loading rules", error);
        toast({
          variant: "destructive",
          title: "Couldn't load automation rules",
          description: "Please try again in a moment.",
        });
      } else if (data) {
        setRules(data as AutomationRule[]);
      }
      setLoading(false);
    };

    loadRules();
  }, [user, toast]);

  const handleCreateRule = async () => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Log in required",
        description: "Sign in to create automation rules.",
      });
      return;
    }

    const thresholdValue = Number(threshold) || 0;
    const durationValue = Number(duration) || 10;

    const base =
      type === "reels_usage"
        ? {
            name: convertToResearch
              ? `Offer research digest when reels exceed ${thresholdValue} tokens`
              : `Auto-focus when reels exceed ${thresholdValue} tokens`,
            description: convertToResearch
              ? "Opens a distraction-free research digest instead of letting you fall into reels."
              : "Starts a short focus session once reels-like usage crosses your limit.",
            trigger_kind: "reels_usage",
            threshold_tokens: thresholdValue,
            threshold_minutes: null,
            auto_start_focus: !convertToResearch,
            focus_duration_minutes: convertToResearch ? null : durationValue,
            alert_only: false,
          }
        : {
            name: "Alert me when entering attention debt",
            description: "Sends a gentle alert the moment your wallet goes negative.",
            trigger_kind: "attention_debt",
            threshold_tokens: null,
            threshold_minutes: null,
            auto_start_focus: false,
            focus_duration_minutes: null,
            alert_only: true,
          };

    setSaving(true);
    const { data, error } = await supabase
      .from("automation_rules")
      .insert({
        user_id: user.id,
        ...base,
      })
      .select("*")
      .single();

    setSaving(false);

    if (error) {
      console.error("Error creating rule", error);
      toast({
        variant: "destructive",
        title: "Couldn't save rule",
        description: error.message ?? "Please try again.",
      });
      return;
    }

    setRules((prev) => [data as AutomationRule, ...prev]);
    toast({ title: "Automation rule added", description: "Your agents will now enforce this rule automatically." });
  };

  const toggleActive = async (rule: AutomationRule) => {
    const { error } = await supabase
      .from("automation_rules")
      .update({ is_active: !rule.is_active })
      .eq("id", rule.id);

    if (error) {
      toast({
        variant: "destructive",
        title: "Couldn't update rule",
        description: error.message ?? "Try again in a moment.",
      });
      return;
    }

    setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, is_active: !r.is_active } : r)));
  };

  const deleteRule = async (rule: AutomationRule) => {
    const { error } = await supabase
      .from("automation_rules")
      .delete()
      .eq("id", rule.id);

    if (error) {
      toast({
        variant: "destructive",
        title: "Couldn't delete rule",
        description: error.message ?? "Try again in a moment.",
      });
      return;
    }

    setRules((prev) => prev.filter((r) => r.id !== rule.id));
    toast({ title: "Rule removed", description: "Your agents will stop using this automation." });
  };

  return (
    <Card className="mw-card-hover animate-fade-in">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-primary" />
          <p className="mw-kpi-label">Automation rules</p>
        </div>
        <CardTitle className="text-base">Teach your agents how you like to focus</CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Create simple if-this-then-that rules, like auto-starting focus after heavy reels usage or alerting on attention debt.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3 rounded-xl border border-border/70 bg-background/40 p-3 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="outline" className="text-[0.65rem]">
              1 · Choose trigger
            </Badge>
            <Select value={type} onValueChange={(v) => setType(v as any)}>
              <SelectTrigger className="h-8 w-full max-w-xs rounded-full border-border/70 bg-background/60 px-3 text-xs">
                <SelectValue placeholder="Select trigger" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="reels_usage">Reels usage above tokens</SelectItem>
                <SelectItem value="attention_debt">When entering attention debt</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {type === "reels_usage" && (
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="text-[0.65rem]">
                2 · Set limits
              </Badge>
              <div className="flex flex-col gap-2 text-xs sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <span>When reels spend exceeds</span>
                  <Input
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value.replace(/[^0-9]/g, ""))}
                    className="h-8 w-16 rounded-full border-border/70 bg-background/60 px-2 text-xs"
                    inputMode="numeric"
                  />
                  <span>tokens,</span>
                  {!convertToResearch && (
                    <>
                      <span>auto-start a</span>
                      <Input
                        value={duration}
                        onChange={(e) => setDuration(e.target.value.replace(/[^0-9]/g, ""))}
                        className="h-8 w-16 rounded-full border-border/70 bg-background/60 px-2 text-xs"
                        inputMode="numeric"
                      />
                      <span>min focus.</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={convertToResearch} onCheckedChange={setConvertToResearch} id="convert-to-research" />
                  <label htmlFor="convert-to-research" className="text-xs text-muted-foreground">
                    Instead of auto-focus, open a distraction-free research digest
                  </label>
                </div>
              </div>
            </div>
          )}

          {type === "attention_debt" && (
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="text-[0.65rem]">
                2 · Choose action
              </Badge>
              <p className="text-xs text-muted-foreground">
                When your wallet balance drops below zero, MindWallet will send a gentle alert instead of blocking you.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Badge variant="outline" className="text-[0.65rem]">
              3 · Save rule
            </Badge>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateRule}
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-full px-3 text-[0.75rem]"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add rule
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[0.76rem] font-medium text-muted-foreground">Your current rules</p>
          {loading ? (
            <p className="text-[0.8rem] text-muted-foreground">Loading rules…</p>
          ) : rules.length === 0 ? (
            <p className="text-[0.8rem] text-muted-foreground">
              No rules yet. Try creating an auto-focus rule for reels or an attention-debt alert to see your agents in action.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {rules.map((rule) => (
                <li
                  key={rule.id}
                  className="flex items-start gap-3 rounded-xl border border-border/70 bg-background/40 px-3 py-2.5"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{rule.name}</span>
                      <Badge variant="outline" className="text-[0.65rem]">
                        {rule.trigger_kind === "reels_usage" ? "Reels usage" : "Attention debt"}
                      </Badge>
                    </div>
                    {rule.description && (
                      <p className="text-[0.78rem] text-muted-foreground">{rule.description}</p>
                    )}
                    {rule.trigger_kind === "reels_usage" && rule.threshold_tokens != null && (
                      <p className="text-[0.72rem] text-muted-foreground">
                        Triggers when reels tokens &gt; {rule.threshold_tokens} and starts a {rule.focus_duration_minutes ?? 10}
                        min focus.
                      </p>
                    )}
                    {rule.trigger_kind === "attention_debt" && (
                      <p className="text-[0.72rem] text-muted-foreground">
                        Triggers as soon as your balance goes below zero and sends an alert.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2 text-[0.72rem] text-muted-foreground">
                      <span>{rule.is_active ? "Active" : "Paused"}</span>
                      <Switch checked={rule.is_active} onCheckedChange={() => toggleActive(rule)} />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[0.72rem] text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => deleteRule(rule)}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
