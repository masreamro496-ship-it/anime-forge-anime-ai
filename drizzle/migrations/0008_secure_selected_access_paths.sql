REVOKE ALL ON FUNCTION public.grant_admin_by_code(text) FROM PUBLIC, anon, authenticated;
DROP FUNCTION IF EXISTS public.grant_admin_by_code(text);

CREATE OR REPLACE FUNCTION public.prevent_self_pro_membership_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND auth.uid() = OLD.id
     AND NOT public.has_role(auth.uid(), 'admin'::public.app_role)
     AND (NEW.is_pro IS DISTINCT FROM OLD.is_pro
       OR NEW.pro_expires_at IS DISTINCT FROM OLD.pro_expires_at) THEN
    RAISE EXCEPTION 'membership status is managed by administration';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_profiles_protection ON public.profiles;
CREATE TRIGGER trg_profiles_protection
BEFORE UPDATE OF is_pro, pro_expires_at ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_self_pro_membership_changes();

CREATE OR REPLACE FUNCTION public.enforce_gd_listing_review()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND NOT public.has_role(auth.uid(), 'admin'::public.app_role)
     AND NEW.status = 'approved'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
    RAISE EXCEPTION 'listing approval requires staff review';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_gd_listing_review ON public.gd_listings;
CREATE TRIGGER trg_gd_listing_review
BEFORE INSERT OR UPDATE OF status ON public.gd_listings
FOR EACH ROW EXECUTE FUNCTION public.enforce_gd_listing_review();

DROP POLICY IF EXISTS "gd_purchases buyer insert" ON public.gd_purchases;
CREATE POLICY "gd_purchases buyer insert pending only"
ON public.gd_purchases FOR INSERT TO authenticated
WITH CHECK (
  buyer_id = (SELECT auth.uid())
  AND status = 'pending'
  AND EXISTS (
    SELECT 1
    FROM public.gd_listings AS l
    WHERE l.id = public.gd_purchases.listing_id
      AND l.owner_id = public.gd_purchases.seller_id
      AND l.price_usd = public.gd_purchases.price_usd
      AND l.status = 'approved'
      AND l.owner_id <> (SELECT auth.uid())
  )
);

CREATE OR REPLACE FUNCTION public.gd_copy_template_to_buyer(p_purchase_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_purchase public.gd_purchases;
  v_listing public.gd_listings;
  v_new_id uuid;
BEGIN
  SELECT * INTO v_purchase
  FROM public.gd_purchases
  WHERE id = p_purchase_id
  FOR UPDATE;

  IF v_purchase.id IS NULL
     OR v_purchase.buyer_id IS DISTINCT FROM auth.uid()
     OR v_purchase.status NOT IN ('completed', 'approved') THEN
    RAISE EXCEPTION 'purchase is not approved for delivery';
  END IF;

  IF v_purchase.copied_project_id IS NOT NULL THEN
    RETURN v_purchase.copied_project_id;
  END IF;

  SELECT * INTO v_listing
  FROM public.gd_listings
  WHERE id = v_purchase.listing_id;

  IF v_listing.id IS NULL
     OR v_listing.owner_id IS DISTINCT FROM v_purchase.seller_id THEN
    RAISE EXCEPTION 'listing owner does not match the purchase';
  END IF;

  IF v_listing.project_id IS NULL THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.gd_projects (owner_id, title, canvas_json, width, height, thumbnail_url)
  SELECT v_purchase.buyer_id, p.title, p.canvas_json, p.width, p.height, p.thumbnail_url
  FROM public.gd_projects AS p
  WHERE p.id = v_listing.project_id
    AND p.owner_id = v_listing.owner_id
  RETURNING id INTO v_new_id;

  IF v_new_id IS NULL THEN
    RAISE EXCEPTION 'source project is not owned by the listing creator';
  END IF;

  UPDATE public.gd_purchases
  SET copied_project_id = v_new_id
  WHERE id = p_purchase_id;

  UPDATE public.gd_listings
  SET downloads_count = downloads_count + 1
  WHERE id = v_listing.id;

  RETURN v_new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.gd_copy_template_to_buyer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gd_copy_template_to_buyer(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.derive_chat_room_role_flags()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.is_admin := public.has_role(NEW.user_id, 'admin'::public.app_role);
  NEW.is_moderator := public.has_role(NEW.user_id, 'moderator'::public.app_role);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_chat_room_role_flags ON public.chat_room_messages;
CREATE TRIGGER trg_chat_room_role_flags
BEFORE INSERT OR UPDATE OF is_admin, is_moderator ON public.chat_room_messages
FOR EACH ROW EXECUTE FUNCTION public.derive_chat_room_role_flags();

CREATE OR REPLACE FUNCTION public.prevent_owner_publishing_shorts()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND auth.uid() = NEW.user_id
     AND NOT public.has_role(auth.uid(), 'admin'::public.app_role)
     AND NEW.status = 'published' THEN
    RAISE EXCEPTION 'shorts require server or staff publishing';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_shorts_review_status ON public.shorts;
CREATE TRIGGER trg_shorts_review_status
BEFORE INSERT OR UPDATE OF status ON public.shorts
FOR EACH ROW EXECUTE FUNCTION public.prevent_owner_publishing_shorts();

CREATE OR REPLACE FUNCTION public.reserve_novita_video(
  _uid uuid,
  _prompt text,
  _start_image text,
  _end_image text,
  _duration integer
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_request_id uuid := gen_random_uuid();
  v_balance integer;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF _uid IS NULL
     OR _prompt IS NULL
     OR char_length(btrim(_prompt)) < 5
     OR char_length(_prompt) > 4000
     OR _start_image IS NULL
     OR _end_image IS NULL
     OR _duration IS NULL
     OR _duration < 1
     OR _duration > 15 THEN
    RAISE EXCEPTION 'invalid_video_request';
  END IF;

  UPDATE public.lv_wallets
  SET balance = balance - 25, updated_at = now()
  WHERE user_id = _uid AND balance >= 25
  RETURNING balance INTO v_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'insufficient_credits';
  END IF;

  INSERT INTO public.generation_requests (
    id, user_id, type, prompt, start_image_url, end_image_url,
    duration_seconds, credits_charged, status, provider
  ) VALUES (
    v_request_id, _uid, 'video'::public.gen_type, btrim(_prompt), _start_image, _end_image,
    _duration, 25, 'pending'::public.gen_status, 'novita'
  );

  INSERT INTO public.lv_transactions (user_id, amount, reason)
  VALUES (_uid, -25, 'novita_video_reserve:' || v_request_id::text);

  RETURN v_request_id;
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_novita_video(uuid, text, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_novita_video(uuid, text, text, text, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.finalize_novita_video(
  _uid uuid,
  _request_id uuid,
  _provider_task_id text,
  _status text,
  _admin_notes text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_request public.generation_requests;
  v_refund_reason text;
  v_refund integer;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF _uid IS NULL OR _request_id IS NULL OR _status NOT IN ('processing', 'failed') THEN
    RAISE EXCEPTION 'invalid_video_result';
  END IF;

  SELECT * INTO v_request
  FROM public.generation_requests
  WHERE id = _request_id AND user_id = _uid
  FOR UPDATE;
  IF v_request.id IS NULL THEN
    RAISE EXCEPTION 'video_request_not_found';
  END IF;
  IF v_request.status = 'failed'::public.gen_status THEN
    RETURN;
  END IF;

  UPDATE public.generation_requests
  SET status = _status::public.gen_status,
      provider = 'novita',
      provider_task_id = NULLIF(_provider_task_id, ''),
      admin_notes = NULLIF(_admin_notes, ''),
      updated_at = now()
  WHERE id = _request_id AND user_id = _uid;

  IF _status = 'failed' THEN
    v_refund := v_request.credits_charged::integer;
    v_refund_reason := 'novita_video_refund:' || _request_id::text;
    IF v_refund > 0 AND NOT EXISTS (
      SELECT 1 FROM public.lv_transactions
      WHERE user_id = _uid AND reason = v_refund_reason
    ) THEN
      UPDATE public.lv_wallets
      SET balance = balance + v_refund, updated_at = now()
      WHERE user_id = _uid;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'wallet_not_found_for_refund';
      END IF;
      INSERT INTO public.lv_transactions (user_id, amount, reason)
      VALUES (_uid, v_refund, v_refund_reason);
    END IF;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.finalize_novita_video(uuid, uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_novita_video(uuid, uuid, text, text, text) TO service_role;

CREATE OR REPLACE VIEW public.shorts_public_index
WITH (security_barrier = true)
AS
SELECT id
FROM public.shorts
WHERE status IN ('test_queue'::public.short_status, 'published'::public.short_status);
REVOKE ALL ON public.shorts_public_index FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.shorts_public_index TO anon, authenticated;

DROP POLICY IF EXISTS "likes: public read" ON public.shorts_likes;
CREATE POLICY "likes: published shorts read"
ON public.shorts_likes FOR SELECT TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.shorts_public_index AS s
  WHERE s.id = public.shorts_likes.short_id
));
GRANT SELECT ON public.shorts_likes TO anon;

DROP POLICY IF EXISTS "comments: public read" ON public.shorts_comments;
CREATE POLICY "comments: published shorts read"
ON public.shorts_comments FOR SELECT TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.shorts_public_index AS s
  WHERE s.id = public.shorts_comments.short_id
));
GRANT SELECT ON public.shorts_comments TO anon;

DROP POLICY IF EXISTS "wc_matches read all" ON public.wc_matches;
REVOKE SELECT ON public.wc_matches FROM anon;
CREATE OR REPLACE VIEW public.wc_matches_public
WITH (security_barrier = true)
AS
SELECT id, team_a, team_b, match_time, reward_credits, result_a, result_b, status, finished_at, created_at
FROM public.wc_matches;
REVOKE ALL ON public.wc_matches_public FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.wc_matches_public TO anon, authenticated;

DROP POLICY IF EXISTS "anyone can view anime media listings" ON public.anime_media;
CREATE POLICY "anime media owner or staff select"
ON public.anime_media FOR SELECT TO authenticated
USING (
  (SELECT auth.uid()) = user_id
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'moderator'::public.app_role))
);
REVOKE SELECT ON public.anime_media FROM anon;
CREATE OR REPLACE VIEW public.anime_media_public
WITH (security_barrier = true)
AS
SELECT id, kind, title, description, thumbnail_path, duration_seconds, price_credits,
       purchases_count, author_name, author_is_pro, author_is_moderator
FROM public.anime_media;
REVOKE ALL ON public.anime_media_public FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.anime_media_public TO anon, authenticated;