DROP POLICY IF EXISTS "Post likes are readable" ON public.post_likes;
CREATE POLICY "Likes on visible posts are readable" ON public.post_likes FOR SELECT TO anon, authenticated
USING (user_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_likes.post_id AND public.can_view_profile_posts(p.author_id)));