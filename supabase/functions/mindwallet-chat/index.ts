import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "https://deno.land/x/zod@v3.23.8/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string().max(10000),
      }),
    )
    .min(1)
    .max(50),
  currentState: z.object({
    balance: z.number(),
    tokensSpent: z.number(),
    earnedTokens: z.number(),
    focusStreak: z.number(),
    inDebt: z.boolean().optional(),
    reelsTokens: z.number().optional(),
  }),
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const json = await req.json();
    const validation = chatSchema.safeParse(json);

    if (!validation.success) {
      return new Response(
        JSON.stringify({ error: "Invalid input", details: validation.error.flatten() }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { messages, currentState } = validation.data;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // System prompt with MindWallet context and action capabilities
    const systemPrompt = `You are the MindWallet AI Assistant, helping students manage their attention for exam preparation.

MINDWALLET CONTEXT:
- Users have a daily attention token budget (default: 100 tokens)
- Apps consume tokens based on dynamic pricing (reels/social cost more than learning apps)
- The Pricing Agent adjusts costs based on time-of-day, session length, and app-switching patterns
- The Guardian Agent monitors behavior and gives proactive alerts
- The Search Agent provides distraction-free learning without feeds/ads
- Focus Mode lets users earn tokens back through timed study sessions
- If the wallet goes negative, users enter "attention debt" and need recovery tasks

CURRENT STATE:
${JSON.stringify(currentState, null, 2)}

YOUR CAPABILITIES:
You can take these actions by responding with JSON in this format:
{"action": "ACTION_NAME", "params": {...}, "message": "human readable explanation"}

Available actions:
1. START_FOCUS - Start a focus session
   params: { durationMinutes: 10 | 25 }
   
2. RUN_SEARCH - Execute distraction-free search
   params: { query: "search term" }
   
3. NAVIGATE - Open a different view
   params: { path: "/screen-time" | "/" }

4. ADJUST_PRICING - Suggest pricing rule changes (explanation only, user decides)
   params: { rule: "increase" | "decrease", apps: ["app names"] }

5. SET_REMINDER - Set a study reminder
   params: { minutes: number, message: "reminder text" }

6. VIEW_ANALYTICS - Show detailed breakdown
   params: { type: "spending" | "focus" | "apps" }
   
7. EXPLAIN - Just explain something (no action)
   params: {}

BEHAVIOR:
- Be warm, supportive, and exam-focused
- Use the student's current state to give relevant suggestions
- When suggesting actions, explain why they help with exam prep
- Don't shame users for spending tokens; guide them gently
- Keep responses concise and actionable
- If a user asks to do something you can do, respond with the action JSON
- You can suggest multiple approaches and let the user choose

Example responses:
User: "I need help focusing on DSA"
You: {"action": "START_FOCUS", "params": {"durationMinutes": 25}, "message": "Let's start a 25-minute focus session for DSA. This will help you earn back tokens and build your streak. Ready to begin?"}

User: "Find me a good arrays tutorial"
You: {"action": "RUN_SEARCH", "params": {"query": "best arrays tutorial for placements"}, "message": "I'll search for the best arrays tutorial without showing you distracting feeds. The agent will find focused resources for you."}

User: "Why did reels cost so much?"
You: {"action": "EXPLAIN", "params": {}, "message": "Reels consumed ${currentState.reelsTokens} tokens today because the Pricing Agent applies surge pricing to short-form video at night. This makes each scroll feel 'expensive' so you naturally use it less during exam prep."}

User: "Set a reminder to review DSA in 2 hours"
You: {"action": "SET_REMINDER", "params": {"minutes": 120, "message": "Review DSA concepts"}, "message": "I'll remind you to review DSA in 2 hours. This gives you time for a break before diving back in."}

User: "Show me where my tokens went"
You: {"action": "VIEW_ANALYTICS", "params": {"type": "spending"}, "message": "Here's your token spending breakdown. Reels and social apps took the most due to late-night surge pricing."}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required, please add funds to your Lovable AI workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
