-- Mitarbeiter-Rollen (Support, Buchhaltung) mit eingeschränkten Rechten im Betreiber-Bereich.
-- Vergabe nur durch Betreiber (Edge Function role-admin) oder in Cloud → Database.
CREATE TABLE public.staff_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('support', 'accounting')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.staff_roles ENABLE ROW LEVEL SECURITY;
CREATE INDEX staff_roles_granted_by_idx ON public.staff_roles(granted_by);
CREATE POLICY "Read own staff role" ON public.staff_roles FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Operators view staff roles" ON public.staff_roles FOR SELECT TO authenticated USING (public.is_operator());
-- Keine INSERT/UPDATE/DELETE-Policies: Schreiben nur serverseitig nach Betreiber-Prüfung.

CREATE FUNCTION public.has_staff_role(_role text)
RETURNS boolean LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.staff_roles WHERE user_id = (SELECT auth.uid()) AND role = _role);
$$;
GRANT EXECUTE ON FUNCTION public.has_staff_role(text) TO authenticated;

-- Support: Tickets beantworten, Unternehmen und Kontakt-E-Mails sehen
CREATE POLICY "Support views properties" ON public.properties FOR SELECT TO authenticated USING (public.has_staff_role('support'));
CREATE POLICY "Support views profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_staff_role('support'));
CREATE POLICY "Support views tickets" ON public.support_tickets FOR SELECT TO authenticated USING (public.has_staff_role('support'));
CREATE POLICY "Support updates tickets" ON public.support_tickets FOR UPDATE TO authenticated
  USING (public.has_staff_role('support')) WITH CHECK (public.has_staff_role('support'));
CREATE POLICY "Support views support messages" ON public.support_messages FOR SELECT TO authenticated USING (public.has_staff_role('support'));
CREATE POLICY "Support writes support messages" ON public.support_messages FOR INSERT TO authenticated
  WITH CHECK (sender_role = 'operator' AND sender_id = (SELECT auth.uid()) AND public.has_staff_role('support'));

-- Buchhaltung: Zahlungen und Zahlungskonten nur lesen
CREATE POLICY "Accounting views properties" ON public.properties FOR SELECT TO authenticated USING (public.has_staff_role('accounting'));
CREATE POLICY "Accounting views payments" ON public.payments FOR SELECT TO authenticated USING (public.has_staff_role('accounting'));
CREATE POLICY "Accounting views payment accounts" ON public.payment_accounts FOR SELECT TO authenticated USING (public.has_staff_role('accounting'));