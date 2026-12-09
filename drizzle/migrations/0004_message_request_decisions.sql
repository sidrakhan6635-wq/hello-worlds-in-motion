CREATE TABLE public.message_request_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  peer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('accepted','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, peer_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.message_request_decisions TO authenticated;
GRANT ALL ON public.message_request_decisions TO service_role;
ALTER TABLE public.message_request_decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own decisions" ON public.message_request_decisions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Create own decisions" ON public.message_request_decisions FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Update own decisions" ON public.message_request_decisions FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Delete own decisions" ON public.message_request_decisions FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));