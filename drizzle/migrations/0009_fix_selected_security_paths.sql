CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
     AND (
       auth.role() = 'service_role'
       OR _user_id = auth.uid()
       OR EXISTS (
         SELECT 1 FROM public.user_roles AS caller_role
         WHERE caller_role.user_id = auth.uid()
           AND caller_role.role = 'admin'::public.app_role
       )
     )
     AND EXISTS (
       SELECT 1 FROM public.user_roles AS target_role
       WHERE target_role.user_id = _user_id
         AND target_role.role = _role
     );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_view_project_video(_project_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
     AND _user_id = auth.uid()
     AND (
       EXISTS (
         SELECT 1 FROM public.shorts AS s
         WHERE s.id = _project_id AND s.user_id = auth.uid()
       )
       OR public.has_role(auth.uid(), 'admin'::public.app_role)
       OR EXISTS (
         SELECT 1 FROM public.project_purchases AS p
         WHERE p.project_id = _project_id
           AND p.buyer_id = auth.uid()
           AND p.status = 'approved'::public.purchase_status
       )
     );
$$;
REVOKE ALL ON FUNCTION public.can_view_project_video(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_project_video(uuid, uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.purge_expired_chat() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_chat() TO service_role;

CREATE OR REPLACE FUNCTION public.can_access_anime_media_servers(_media_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM public.anime_media AS m
       WHERE m.id = _media_id
         AND (
           m.user_id = auth.uid()
           OR m.price_credits <= 0
           OR public.has_role(auth.uid(), 'admin'::public.app_role)
           OR public.has_role(auth.uid(), 'moderator'::public.app_role)
           OR EXISTS (
             SELECT 1 FROM public.anime_media_purchases AS p
             WHERE p.media_id = m.id AND p.buyer_id = auth.uid()
           )
         )
     );
$$;
REVOKE ALL ON FUNCTION public.can_access_anime_media_servers(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_anime_media_servers(uuid) TO authenticated, service_role;
DROP POLICY IF EXISTS "servers readable" ON public.media_servers;
CREATE POLICY "servers readable after media access" ON public.media_servers
  FOR SELECT TO authenticated
  USING (public.can_access_anime_media_servers(media_id));
REVOKE SELECT ON public.media_servers FROM anon;

DROP POLICY IF EXISTS "authed can read matches" ON public.wc_pvp_matches;
REVOKE SELECT ON public.wc_pvp_matches FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.derive_anime_media_author_flags()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.author_is_pro := EXISTS (
    SELECT 1 FROM public.profiles AS p
    WHERE p.id = NEW.user_id AND p.is_pro
  ) OR EXISTS (
    SELECT 1 FROM public.user_roles AS r
    WHERE r.user_id = NEW.user_id AND r.role = 'pro'::public.app_role
  );
  NEW.author_is_moderator := EXISTS (
    SELECT 1 FROM public.user_roles AS r
    WHERE r.user_id = NEW.user_id
      AND r.role IN ('admin'::public.app_role, 'moderator'::public.app_role)
  );
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.derive_anime_media_author_flags() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_anime_media_author_flags ON public.anime_media;
CREATE TRIGGER trg_anime_media_author_flags
  BEFORE INSERT OR UPDATE OF user_id, author_is_pro, author_is_moderator
  ON public.anime_media
  FOR EACH ROW EXECUTE FUNCTION public.derive_anime_media_author_flags();

CREATE TABLE IF NOT EXISTS public.gd_feed_likes (
  post_id uuid NOT NULL REFERENCES public.gd_feed_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.gd_feed_likes TO authenticated;
GRANT ALL ON public.gd_feed_likes TO service_role;
ALTER TABLE public.gd_feed_likes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "gd_feed_likes own select" ON public.gd_feed_likes;
CREATE POLICY "gd_feed_likes own select" ON public.gd_feed_likes
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "gd_feed_likes own insert" ON public.gd_feed_likes;
CREATE POLICY "gd_feed_likes own insert" ON public.gd_feed_likes
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "gd_feed_likes own delete" ON public.gd_feed_likes;
CREATE POLICY "gd_feed_likes own delete" ON public.gd_feed_likes
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.update_gd_feed_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.gd_feed_posts
    SET likes_count = likes_count + 1
    WHERE id = NEW.post_id;
    RETURN NEW;
  END IF;
  UPDATE public.gd_feed_posts
  SET likes_count = GREATEST(likes_count - 1, 0)
  WHERE id = OLD.post_id;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.update_gd_feed_likes_count() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_gd_feed_likes_count ON public.gd_feed_likes;
CREATE TRIGGER trg_gd_feed_likes_count
  AFTER INSERT OR DELETE ON public.gd_feed_likes
  FOR EACH ROW EXECUTE FUNCTION public.update_gd_feed_likes_count();
DROP POLICY IF EXISTS "gd_feed like update" ON public.gd_feed_posts;
REVOKE UPDATE ON public.gd_feed_posts FROM authenticated;

CREATE OR REPLACE FUNCTION public.submit_goku_voice_request(_uid uuid, _prompt text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _request_id uuid := gen_random_uuid();
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF _uid IS NULL OR _prompt IS NULL
     OR char_length(btrim(_prompt)) < 5
     OR char_length(_prompt) > 4000 THEN
    RAISE EXCEPTION 'invalid_voice_request';
  END IF;
  IF NOT (
    EXISTS (SELECT 1 FROM public.profiles AS p WHERE p.id = _uid AND p.is_pro)
    OR EXISTS (
      SELECT 1 FROM public.user_roles AS r
      WHERE r.user_id = _uid AND r.role = 'pro'::public.app_role
    )
  ) THEN
    RAISE EXCEPTION 'pro_membership_required';
  END IF;
  UPDATE public.lv_wallets
  SET balance = balance - 10, updated_at = now()
  WHERE user_id = _uid AND balance >= 10;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'insufficient_credits';
  END IF;
  INSERT INTO public.generation_requests (
    id, user_id, type, prompt, credits_charged, status
  ) VALUES (
    _request_id, _uid, 'goku_voice'::public.gen_type, btrim(_prompt), 10, 'pending'::public.gen_status
  );
  INSERT INTO public.lv_transactions (user_id, amount, reason)
  VALUES (_uid, -10, 'goku_voice_request:' || _request_id::text);
  RETURN _request_id;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_goku_voice_request(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_goku_voice_request(uuid, text) TO service_role;
DROP POLICY IF EXISTS "gen: self insert" ON public.generation_requests;
REVOKE INSERT ON public.generation_requests FROM anon, authenticated;