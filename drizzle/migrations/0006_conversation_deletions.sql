CREATE TABLE public.conversation_deletions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  peer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, peer_id)
);
CREATE INDEX conversation_deletions_peer_id_idx ON public.conversation_deletions (peer_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversation_deletions TO authenticated;
GRANT ALL ON public.conversation_deletions TO service_role;
ALTER TABLE public.conversation_deletions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own chat deletions" ON public.conversation_deletions FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Create own chat deletions" ON public.conversation_deletions FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Update own chat deletions" ON public.conversation_deletions FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Remove own chat deletions" ON public.conversation_deletions FOR DELETE TO authenticated USING (user_id = (select auth.uid()));