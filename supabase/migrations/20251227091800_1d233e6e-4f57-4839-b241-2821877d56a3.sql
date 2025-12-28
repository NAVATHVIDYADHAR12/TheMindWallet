-- Create profiles table for user info
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  avatar_url text,
  preferred_focus_minutes integer DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles RLS: users can manage their own profile
DROP POLICY IF EXISTS "Profiles are viewable by owner" ON public.profiles;
CREATE POLICY "Profiles are viewable by owner" ON public.profiles
FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile" ON public.profiles
FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
FOR UPDATE USING (auth.uid() = id);

-- Create usage_history table to store per-user patterns
CREATE TABLE IF NOT EXISTS public.usage_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_date date NOT NULL DEFAULT CURRENT_DATE,
  category text NOT NULL, -- e.g. 'reels', 'shorts', 'scroll'
  tokens_used integer NOT NULL DEFAULT 0,
  focus_minutes integer NOT NULL DEFAULT 0,
  attention_debt_tokens integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.usage_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own usage history" ON public.usage_history;
CREATE POLICY "Users can view their own usage history" ON public.usage_history
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own usage history" ON public.usage_history;
CREATE POLICY "Users can insert their own usage history" ON public.usage_history
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create automation_rules table for user-defined triggers
CREATE TABLE IF NOT EXISTS public.automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  trigger_kind text NOT NULL, -- e.g. 'reels_usage', 'attention_debt'
  threshold_tokens integer,   -- e.g. 50 tokens
  threshold_minutes integer,  -- optional time-based threshold
  auto_start_focus boolean NOT NULL DEFAULT false,
  focus_duration_minutes integer DEFAULT 10,
  alert_only boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own automation rules" ON public.automation_rules;
CREATE POLICY "Users can view their own automation rules" ON public.automation_rules
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own automation rules" ON public.automation_rules;
CREATE POLICY "Users can insert their own automation rules" ON public.automation_rules
FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own automation rules" ON public.automation_rules;
CREATE POLICY "Users can update their own automation rules" ON public.automation_rules
FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own automation rules" ON public.automation_rules;
CREATE POLICY "Users can delete their own automation rules" ON public.automation_rules
FOR DELETE USING (auth.uid() = user_id);

-- Simple trigger function to keep updated_at fresh for profiles and automation_rules
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_automation_rules_updated_at ON public.automation_rules;
CREATE TRIGGER set_automation_rules_updated_at
BEFORE UPDATE ON public.automation_rules
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();