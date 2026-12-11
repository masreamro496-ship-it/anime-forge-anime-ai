CREATE TABLE public.lv_purchase_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text,
  kind text NOT NULL CHECK (kind IN ('credits','wheel')),
  credits integer NOT NULL DEFAULT 0,
  spins integer NOT NULL DEFAULT 0,
  amount_egp integer NOT NULL,
  method text NOT NULL,
  transaction_number text NOT NULL UNIQUE,
  proof_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lv_purchase_requests_status_idx ON public.lv_purchase_requests (status, created_at DESC);
CREATE INDEX lv_purchase_requests_user_idx ON public.lv_purchase_requests (user_id, created_at DESC);
ALTER TABLE public.lv_purchase_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lv_purchase_requests FROM anon, authenticated;
GRANT ALL ON public.lv_purchase_requests TO service_role;

CREATE OR REPLACE FUNCTION public.lv_review_purchase(_id uuid, _approve boolean, _note text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _r lv_purchase_requests%ROWTYPE;
BEGIN
  SELECT * INTO _r FROM lv_purchase_requests WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  IF _r.status <> 'pending' THEN RAISE EXCEPTION 'already_reviewed'; END IF;
  UPDATE lv_purchase_requests SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
    admin_note = _note, reviewed_at = now() WHERE id = _id;
  IF _approve THEN
    IF _r.kind = 'credits' THEN
      PERFORM lv_ensure_wallet(_r.user_id, 0);
      PERFORM lv_adjust(_r.user_id, _r.credits, 'purchase:' || _r.id);
    ELSE
      INSERT INTO lv_wheel_extra (user_id, spins) VALUES (_r.user_id, _r.spins)
      ON CONFLICT (user_id) DO UPDATE SET spins = lv_wheel_extra.spins + EXCLUDED.spins;
    END IF;
  END IF;
  RETURN jsonb_build_object('ok', true, 'kind', _r.kind, 'credits', _r.credits, 'spins', _r.spins);
END $$;
REVOKE ALL ON FUNCTION public.lv_review_purchase(uuid, boolean, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lv_review_purchase(uuid, boolean, text) TO service_role;