-- Opt-in two-factor (e-mail code). Written only by the login-pin edge function.
CREATE TABLE public.mfa_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.mfa_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own mfa settings" ON public.mfa_settings FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
