-- 1. Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  cover_url TEXT,
  is_private BOOLEAN NOT NULL DEFAULT false,
  is_sample BOOLEAN NOT NULL DEFAULT false,
  followers_base_count INTEGER NOT NULL DEFAULT 0,
  following_base_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX profiles_username_idx ON public.profiles (lower(username));

GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
ON public.profiles FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (id = (select auth.uid()) AND user_id = (select auth.uid()));

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (id = (select auth.uid()))
WITH CHECK (id = (select auth.uid()));

CREATE POLICY "Users can delete their own profile"
ON public.profiles FOR DELETE TO authenticated
USING (id = (select auth.uid()));

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_name TEXT;
  clean_username TEXT;
BEGIN
  base_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(COALESCE(NEW.email, 'hello_user'), '@', 1)
  );
  clean_username := lower(regexp_replace(split_part(COALESCE(NEW.email, 'user'), '@', 1), '[^a-zA-Z0-9_]', '', 'g'));
  IF length(clean_username) < 3 THEN
    clean_username := 'hello_' || clean_username;
  END IF;
  clean_username := clean_username || '_' || substr(replace(NEW.id::text, '-', ''), 1, 4);

  INSERT INTO public.profiles (id, user_id, username, display_name, bio)
  VALUES (NEW.id, NEW.id, clean_username, base_name, 'Namaste! New on Hello App')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Follows (with Public/Private approval workflow)
CREATE TABLE public.follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'accepted' CHECK (status IN ('pending', 'accepted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX follows_follower_id_idx ON public.follows (follower_id);
CREATE INDEX follows_following_status_idx ON public.follows (following_id, status);

GRANT SELECT ON public.follows TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;

ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Accepted follows and own requests are readable"
ON public.follows FOR SELECT TO anon, authenticated
USING (
  status = 'accepted'
  OR follower_id = (select auth.uid())
  OR following_id = (select auth.uid())
);

CREATE POLICY "Users can follow others"
ON public.follows FOR INSERT TO authenticated
WITH CHECK (follower_id = (select auth.uid()));

CREATE POLICY "Target account can approve follow requests"
ON public.follows FOR UPDATE TO authenticated
USING (following_id = (select auth.uid()))
WITH CHECK (following_id = (select auth.uid()));

CREATE POLICY "Follower or target can remove follow or request"
ON public.follows FOR DELETE TO authenticated
USING (follower_id = (select auth.uid()) OR following_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.enforce_follow_privacy()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_private BOOLEAN;
BEGIN
  SELECT is_private INTO target_private FROM public.profiles WHERE id = NEW.following_id;
  IF COALESCE(target_private, false) THEN
    NEW.status := 'pending';
  ELSE
    NEW.status := 'accepted';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER follows_privacy_trigger
BEFORE INSERT ON public.follows
FOR EACH ROW EXECUTE FUNCTION public.enforce_follow_privacy();

-- Privacy visibility helper
CREATE OR REPLACE FUNCTION public.can_view_profile_posts(_author_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = _author_id
        AND (p.is_private = false OR p.id = (select auth.uid()))
    )
    OR EXISTS (
      SELECT 1 FROM public.follows f
      WHERE f.following_id = _author_id
        AND f.follower_id = (select auth.uid())
        AND f.status = 'accepted'
    );
$$;

-- 3. Posts
CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_type TEXT NOT NULL DEFAULT 'text' CHECK (post_type IN ('photo', 'status', 'text')),
  category TEXT NOT NULL DEFAULT 'Hindi' CHECK (category IN ('Hindi', 'English', 'Bhojpuri', 'Shayari')),
  content TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  bg_style TEXT,
  likes_base_count INTEGER NOT NULL DEFAULT 0,
  shares_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX posts_author_created_idx ON public.posts (author_id, created_at DESC);
CREATE INDEX posts_category_created_idx ON public.posts (category, created_at DESC);
CREATE INDEX posts_created_idx ON public.posts (created_at DESC);

GRANT SELECT ON public.posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.posts TO service_role;

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Visible posts can be read"
ON public.posts FOR SELECT TO anon, authenticated
USING (public.can_view_profile_posts(author_id));

CREATE POLICY "Users can create their own posts"
ON public.posts FOR INSERT TO authenticated
WITH CHECK (author_id = (select auth.uid()));

CREATE POLICY "Users can update their own posts"
ON public.posts FOR UPDATE TO authenticated
USING (author_id = (select auth.uid()))
WITH CHECK (author_id = (select auth.uid()));

CREATE POLICY "Users can delete their own posts"
ON public.posts FOR DELETE TO authenticated
USING (author_id = (select auth.uid()));

-- 4. Post Likes
CREATE TABLE public.post_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (post_id, user_id)
);

CREATE INDEX post_likes_post_id_idx ON public.post_likes (post_id);
CREATE INDEX post_likes_user_id_idx ON public.post_likes (user_id);

GRANT SELECT ON public.post_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.post_likes TO authenticated;
GRANT ALL ON public.post_likes TO service_role;

ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Post likes are readable"
ON public.post_likes FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Users can like posts"
ON public.post_likes FOR INSERT TO authenticated
WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can unlike their own likes"
ON public.post_likes FOR DELETE TO authenticated
USING (user_id = (select auth.uid()));

-- 5. Post Comments
CREATE TABLE public.post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX post_comments_post_created_idx ON public.post_comments (post_id, created_at ASC);
CREATE INDEX post_comments_author_idx ON public.post_comments (author_id);

GRANT SELECT ON public.post_comments TO anon;
GRANT SELECT, INSERT, DELETE ON public.post_comments TO authenticated;
GRANT ALL ON public.post_comments TO service_role;

ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments on visible posts are readable"
ON public.post_comments FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.posts p
    WHERE p.id = post_id AND public.can_view_profile_posts(p.author_id)
  )
);

CREATE POLICY "Users can comment on visible posts"
ON public.post_comments FOR INSERT TO authenticated
WITH CHECK (author_id = (select auth.uid()));

CREATE POLICY "Users can delete their own comments"
ON public.post_comments FOR DELETE TO authenticated
USING (author_id = (select auth.uid()));

-- 6. Direct Messages (text & gallery photos only — strictly no calls)
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX messages_sender_created_idx ON public.messages (sender_id, created_at DESC);
CREATE INDEX messages_receiver_created_idx ON public.messages (receiver_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own direct messages"
ON public.messages FOR SELECT TO authenticated
USING (sender_id = (select auth.uid()) OR receiver_id = (select auth.uid()));

CREATE POLICY "Users can send direct messages"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (sender_id = (select auth.uid()));

CREATE POLICY "Recipients can mark messages read"
ON public.messages FOR UPDATE TO authenticated
USING (receiver_id = (select auth.uid()))
WITH CHECK (receiver_id = (select auth.uid()));

CREATE POLICY "Senders can delete their own messages"
ON public.messages FOR DELETE TO authenticated
USING (sender_id = (select auth.uid()));

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- 7. Storage RLS policies for private 'media' bucket
CREATE POLICY "Authenticated users can read media"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'media');

CREATE POLICY "Users can upload to their own media folder"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "Users can update their own media"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "Users can delete their own media"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

-- 8. Pre-loaded realistic Indian sample profiles & posts
INSERT INTO public.profiles (id, username, display_name, bio, avatar_url, cover_url, is_private, is_sample, followers_base_count, following_base_count)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'ananya_sharma', 'Ananya Sharma', 'Chai lover, Jaipur sunsets & Hindi quotes ✨ Mumbai', 'asset:dp-ananya', 'asset:cover-jaipur', false, true, 14200, 318),
  ('11111111-1111-4111-8111-111111111102', 'rohan_verma', 'Rohan Verma', 'Tech, filter coffee & everyday stories from Bengaluru ☕', 'asset:dp-rohan', 'asset:cover-varanasi', false, true, 8950, 245),
  ('11111111-1111-4111-8111-111111111103', 'kavya_shayari', 'Kavya Mishra', 'Lucknow ki shaam aur dil ki shayari 🌙 Private diary', 'asset:dp-kavya', 'asset:cover-jaipur', true, true, 5420, 112),
  ('11111111-1111-4111-8111-111111111104', 'vikram_patna', 'Vikram Yadav', 'Patna se dil tak ❤️ Bhojpuri status, culture & travel', 'asset:dp-vikram', 'asset:cover-varanasi', false, true, 21800, 410);

INSERT INTO public.posts (id, author_id, post_type, category, content, image_url, bg_style, likes_base_count, shares_count, created_at)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'photo',
    'Hindi',
    'बारिश की बूँदें, गरमा-गरम कुल्हड़ चाय और समोसे — इससे बेहतर शाम और क्या हो सकती है! ☕🌧️',
    'asset:post-chai',
    NULL,
    1248,
    184,
    now() - interval '25 minutes'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111104',
    'status',
    'Shayari',
    'मुस्कुराहट का कोई मोल नहीं होता,
कुछ रिश्तों का कोई तोल नहीं होता,
लोग तो मिल जाते हैं हर मोड़ पर,
पर हर कोई आप जैसा अनमोल नहीं होता। 🧡',
    NULL,
    'sunset-orange',
    2890,
    642,
    now() - interval '2 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111102',
    'photo',
    'English',
    'Golden marigolds and glowing clay diyas turning the whole courtyard into pure magic tonight. Wishing warmth and peace to everyone on Hello App!',
    'asset:post-diwali',
    NULL,
    934,
    129,
    now() - interval '4 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111104',
    'status',
    'Bhojpuri',
    'जइसन सोच रखब, ओइसने दुनिया लागी।
सबके साथे हँस के मिलल करा,
जिंदगी बहुत छोट बा, प्यार बाँटल करा! 🙏✨',
    NULL,
    'marigold',
    3410,
    815,
    now() - interval '6 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    '11111111-1111-4111-8111-111111111101',
    'status',
    'Shayari',
    'वक्त थोड़ा रुक कर चलता है आजकल,
लगता है उसे भी तुम्हारी आदत हो गई है। ✨',
    NULL,
    'royal-indigo',
    1875,
    409,
    now() - interval '9 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    '11111111-1111-4111-8111-111111111102',
    'text',
    'English',
    'Reminder for the week: Small consistent steps beat waiting for the perfect Monday. Drop a "Hello!" if you are building something exciting this month.',
    NULL,
    NULL,
    512,
    67,
    now() - interval '14 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222207',
    '11111111-1111-4111-8111-111111111103',
    'status',
    'Shayari',
    'ख़ामोशियाँ भी बहुत कुछ कह जाती हैं,
बस सुनने वाला अपना होना चाहिए। 🌙',
    NULL,
    'rose-berry',
    640,
    92,
    now() - interval '5 hours'
  );

INSERT INTO public.post_comments (post_id, author_id, content, created_at)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111102', 'Best combo ever! Nothing beats kulhad chai in the rain.', now() - interval '18 minutes'),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111104', 'वाह जी वाह! देख के ही चाय की याद आ गई ☕', now() - interval '10 minutes'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'बहुत ही सुंदर लिखा है! 🧡', now() - interval '1 hour'),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111101', 'एकदम सही बात कहल बा! 🙏', now() - interval '3 hours');
