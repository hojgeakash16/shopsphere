CREATE TABLE products (
  id          SERIAL PRIMARY KEY,
  name        text NOT NULL,
  description text NOT NULL,
  category    text NOT NULL,
  price_paise integer NOT NULL CHECK (price_paise > 0),
  stock       integer NOT NULL CHECK (stock >= 0)
);

-- One row per order, so reserving or releasing twice is harmless.
CREATE TABLE reservations (
  order_id uuid PRIMARY KEY,
  items    jsonb NOT NULL,
  released boolean NOT NULL DEFAULT false
);
