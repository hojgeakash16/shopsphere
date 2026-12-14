CREATE TABLE payments (
  order_id     uuid PRIMARY KEY,
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  method       text NOT NULL,
  status       text NOT NULL CHECK (status IN ('SUCCESS', 'DECLINED')),
  created_at   timestamptz NOT NULL DEFAULT now()
);
