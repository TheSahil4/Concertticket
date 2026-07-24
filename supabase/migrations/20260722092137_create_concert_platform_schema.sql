/*
# Concert & Venue Experience Platform Schema

1. Overview
This migration creates the full data model for an immersive 3D concert discovery,
venue navigation, and ticket purchasing platform. It includes events, venues,
seats (with tier + view-quality metadata), food/merch amenity ordering,
user onboarding preferences, and ticket orders with QR codes.

2. New Tables
- `venues` — Physical venue metadata (name, location, capacity, 3D config blob).
- `events` — Concert events linked to a venue, with artist, genre, date, poster.
- `seats` — Individual seats per event with section, row, number, tier, price,
  status (available/reserved/sold_out/vip), and view-quality metrics
  (stage visibility 1-5, distance to stage, sound score, obstruction notes).
- `amenities` — Venue facilities (food stalls, restrooms, merch, medical, parking,
  exits) with 3D coordinates and type, used for wayfinding overlay.
- `food_items` — Menu items sold at food amenity stalls with price + prep time.
- `food_orders` — In-app food orders (items, status, pickup counter, prep estimate).
- `user_preferences` — Per-user onboarding choices (genres, budget, city).
- `ticket_orders` — Purchased ticket bundles with a secure QR payload + status.

3. Security
- `venues`, `events`, `seats`, `amenities`, `food_items` are public catalog
  data: anon + authenticated can SELECT. Writes are authenticated-only.
- `food_orders`, `user_preferences`, `ticket_orders` are owner-scoped to the
  authenticated user (SELECT/INSERT/UPDATE/DELETE own rows). Owner columns
  default to auth.uid() so inserts that omit user_id still satisfy RLS.

4. Notes
- All owner-scoped tables use `user_id uuid NOT NULL DEFAULT auth.uid()`.
- No destructive operations; idempotent with IF NOT EXISTS.
- Indexes added for common query paths (event_id on seats, venue_id on events).
*/

-- ============ VENUES ============
CREATE TABLE IF NOT EXISTS venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  country text NOT NULL DEFAULT 'USA',
  address text,
  capacity int NOT NULL DEFAULT 50000,
  description text,
  image_url text,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_venues" ON venues;
CREATE POLICY "anon_read_venues" ON venues FOR SELECT TO anon, authenticated USING (true);

-- ============ EVENTS ============
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id uuid NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  title text NOT NULL,
  artist text NOT NULL,
  genre text NOT NULL,
  description text,
  event_date timestamptz NOT NULL,
  duration_minutes int NOT NULL DEFAULT 180,
  price_from numeric NOT NULL DEFAULT 49.00,
  poster_url text,
  stages jsonb NOT NULL DEFAULT '[]'::jsonb,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_events" ON events;
CREATE POLICY "anon_read_events" ON events FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX IF NOT EXISTS idx_events_venue ON events(venue_id);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_genre ON events(genre);

-- ============ SEATS ============
CREATE TABLE IF NOT EXISTS seats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  section text NOT NULL,
  row_label text NOT NULL,
  number int NOT NULL,
  tier text NOT NULL DEFAULT 'general',
  status text NOT NULL DEFAULT 'available',
  price numeric NOT NULL DEFAULT 49.00,
  x numeric NOT NULL DEFAULT 0,
  y numeric NOT NULL DEFAULT 0,
  z numeric NOT NULL DEFAULT 0,
  view_rating int NOT NULL DEFAULT 4 CHECK (view_rating BETWEEN 1 AND 5),
  distance_to_stage numeric NOT NULL DEFAULT 20,
  sound_score int NOT NULL DEFAULT 4 CHECK (sound_score BETWEEN 1 AND 5),
  obstruction_notes text,
  accessible boolean NOT NULL DEFAULT false,
  UNIQUE(section, row_label, number, event_id)
);
ALTER TABLE seats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_seats" ON seats;
CREATE POLICY "anon_read_seats" ON seats FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "auth_update_seats" ON seats;
CREATE POLICY "auth_update_seats" ON seats FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_seats_event ON seats(event_id);
CREATE INDEX IF NOT EXISTS idx_seats_status ON seats(event_id, status);

-- ============ AMENITIES ============
CREATE TABLE IF NOT EXISTS amenities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id uuid NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL,
  x numeric NOT NULL DEFAULT 0,
  y numeric NOT NULL DEFAULT 0,
  z numeric NOT NULL DEFAULT 0,
  description text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE amenities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_amenities" ON amenities;
CREATE POLICY "anon_read_amenities" ON amenities FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX IF NOT EXISTS idx_amenities_venue ON amenities(venue_id);

-- ============ FOOD ITEMS ============
CREATE TABLE IF NOT EXISTS food_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  amenity_id uuid NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric NOT NULL DEFAULT 5.00,
  prep_minutes int NOT NULL DEFAULT 8,
  description text,
  image_url text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE food_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_food_items" ON food_items;
CREATE POLICY "anon_read_food_items" ON food_items FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX IF NOT EXISTS idx_food_items_amenity ON food_items(amenity_id);

-- ============ FOOD ORDERS ============
CREATE TABLE IF NOT EXISTS food_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  amenity_id uuid NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  pickup_counter text,
  prep_estimate_minutes int NOT NULL DEFAULT 8,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE food_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "select_own_food_orders" ON food_orders;
CREATE POLICY "select_own_food_orders" ON food_orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_food_orders" ON food_orders;
CREATE POLICY "insert_own_food_orders" ON food_orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_food_orders" ON food_orders;
CREATE POLICY "update_own_food_orders" ON food_orders FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_food_orders" ON food_orders;
CREATE POLICY "delete_own_food_orders" ON food_orders FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ USER PREFERENCES ============
CREATE TABLE IF NOT EXISTS user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  genres text[] NOT NULL DEFAULT '{}',
  budget_min numeric NOT NULL DEFAULT 0,
  budget_max numeric NOT NULL DEFAULT 500,
  city text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "select_own_preferences" ON user_preferences;
CREATE POLICY "select_own_preferences" ON user_preferences FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_preferences" ON user_preferences;
CREATE POLICY "insert_own_preferences" ON user_preferences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_preferences" ON user_preferences;
CREATE POLICY "update_own_preferences" ON user_preferences FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============ TICKET ORDERS ============
CREATE TABLE IF NOT EXISTS ticket_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  seats jsonb NOT NULL DEFAULT '[]'::jsonb,
  total numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'confirmed',
  qr_payload text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE ticket_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "select_own_ticket_orders" ON ticket_orders;
CREATE POLICY "select_own_ticket_orders" ON ticket_orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_ticket_orders" ON ticket_orders;
CREATE POLICY "insert_own_ticket_orders" ON ticket_orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_ticket_orders" ON ticket_orders;
CREATE POLICY "update_own_ticket_orders" ON ticket_orders FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_ticket_orders_user ON ticket_orders(user_id);
