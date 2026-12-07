-- 1. Tighten public.profiles SELECT policy (remove USING (true) tautology)
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

CREATE POLICY "Public and related profiles are readable"
ON public.profiles FOR SELECT TO anon, authenticated
USING (
  is_private = false
  OR is_sample = true
  OR id = (select auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.follows f
    WHERE (f.following_id = profiles.id AND f.follower_id = (select auth.uid()))
       OR (f.follower_id = profiles.id AND f.following_id = (select auth.uid()))
  )
);

-- 2. Tighten storage.objects SELECT policy on private 'media' bucket
DROP POLICY IF EXISTS "Authenticated users can read media" ON storage.objects;

CREATE POLICY "Users can read own and authorized media"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND (
    owner_id = (select auth.uid())::text
    OR (storage.foldername(name))[1] = (select auth.uid())::text
    OR (
      (storage.foldername(name))[2] = 'messages'
      AND EXISTS (
        SELECT 1 FROM public.messages m
        WHERE m.image_url = 'storage:' || storage.objects.name
          AND (m.sender_id = (select auth.uid()) OR m.receiver_id = (select auth.uid()))
      )
    )
    OR (
      (storage.foldername(name))[2] = 'posts'
      AND EXISTS (
        SELECT 1 FROM public.posts p
        WHERE p.image_url = 'storage:' || storage.objects.name
          AND public.can_view_profile_posts(p.author_id)
      )
    )
    OR (
      (storage.foldername(name))[2] IN ('avatars', 'covers')
      AND EXISTS (
        SELECT 1 FROM public.profiles pr
        WHERE pr.id::text = (storage.foldername(name))[1]
          AND (
            pr.is_private = false
            OR pr.id = (select auth.uid())
            OR EXISTS (
              SELECT 1 FROM public.follows f
              WHERE (f.following_id = pr.id AND f.follower_id = (select auth.uid()))
                 OR (f.follower_id = pr.id AND f.following_id = (select auth.uid()))
            )
          )
      )
    )
  )
);
