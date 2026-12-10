ALTER TABLE public.generation_requests
  ADD COLUMN IF NOT EXISTS charge_reserved boolean NOT NULL DEFAULT false;

UPDATE public.generation_requests AS g
SET charge_reserved = true
WHERE g.status IN ('pending'::public.gen_status, 'in_review'::public.gen_status)
  AND (
    EXISTS (
      SELECT 1 FROM public.lv_transactions AS t
      WHERE t.user_id = g.user_id
        AND t.reason = 'novita_video_reserve:' || g.id::text
    )
    OR EXISTS (
      SELECT 1 FROM public.lv_transactions AS t
      WHERE t.user_id = g.user_id
        AND t.reason = 'goku_voice_request:' || g.id::text
    )
  );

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
    duration_seconds, credits_charged, status, provider, charge_reserved
  ) VALUES (
    v_request_id, _uid, 'video'::public.gen_type, btrim(_prompt), _start_image, _end_image,
    _duration, 25, 'pending'::public.gen_status, 'novita', true
  );
  INSERT INTO public.lv_transactions (user_id, amount, reason)
  VALUES (_uid, -25, 'novita_video_reserve:' || v_request_id::text);
  RETURN v_request_id;
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_novita_video(uuid, text, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_novita_video(uuid, text, text, text, integer) TO service_role;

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
    id, user_id, type, prompt, credits_charged, status, charge_reserved
  ) VALUES (
    _request_id, _uid, 'goku_voice'::public.gen_type, btrim(_prompt), 10, 'pending'::public.gen_status, true
  );
  INSERT INTO public.lv_transactions (user_id, amount, reason)
  VALUES (_uid, -10, 'goku_voice_request:' || _request_id::text);
  RETURN _request_id;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_goku_voice_request(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_goku_voice_request(uuid, text) TO service_role;