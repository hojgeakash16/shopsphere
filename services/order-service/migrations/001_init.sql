CREATE TABLE orders (
  id          uuid PRIMARY KEY,
  user_id     integer NOT NULL,
  email       text NOT NULL,
  status      text NOT NULL CHECK (status IN ('PENDING', 'PAID', 'FAILED')),
  total_paise integer NOT NULL,
  items       jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON orders (user_id, created_at DESC);
