DROP POLICY "Accepted follows and own requests are readable" ON public.follows;

CREATE POLICY "Accepted follows and own requests are readable"
ON public.follows
FOR SELECT
TO anon, authenticated
USING (
  follower_id = (SELECT auth.uid())
  OR following_id = (SELECT auth.uid())
  OR (
    status = 'accepted'
    AND public.can_view_profile_posts(follower_id)
    AND public.can_view_profile_posts(following_id)
  )
);