# MindWallet – Build Plan

A concise implementation checklist for the MindWallet MVP.

## 1. Foundation
- [x] Set up dark, calming design system in `index.css`
- [ ] Add any needed Tailwind extensions (fonts/animations) if required later

## 2. Core UI Shell
- [x] Create a dashboard-first landing page at `src/pages/Index.tsx`
- [x] Add an `AppShell` layout with header/branding
- [ ] Add responsive tweaks for very small screens (<360px)

## 3. Attention Wallet & Usage
- [x] Implement mock usage data and token pricing logic
- [x] Compute tokens spent / earned / balance and debt
- [x] Visualize today vs target and weekly trend
- [ ] Add wallet history view (past days breakdown)

## 4. Agents
- [x] Attention Guardian: derive risk conditions + alerts (rule-based)
- [x] Dopamine Pricing Agent: dynamic cost per app with reasons
- [x] Attention Debt Collector: debt state + recovery task flow
- [x] Reflection & Insight Agent: daily insight card
- [ ] Persist agent decisions once backend is connected

## 5. Focus & Productivity
- [x] Simple focus session timer with rewards
- [x] Streak tracking with gentle decay
- [ ] Multiple focus presets (10 / 25 / 45 min)

## 6. Distraction-Free Search
- [x] Query input and clean result cards using mock data
- [x] Token cost comparison vs manual browsing (visual)
- [ ] Plug into real AI / search when backend is available

## 7. Polish & Demo
- [x] Use toasts for key events (focus complete, recovery done)
- [x] Add signature interaction (parallax + ambient hero surface)
- [ ] Add more microcopy variants for different judge personas

---

This file is intentionally lightweight so you can quickly show what is done and what is left during the demo.
