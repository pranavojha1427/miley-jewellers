-- ============================================================================
-- Miley Jewellers — Owner Studio Supabase Setup (Schema, Storage & Strict RLS)
-- Project: https://supabase.com/dashboard/project/jdtoxltbsjxnyibllofk
--
-- HOW TO RUN ONCE:
-- 1. Replace 'owner@mileyjewellers.com' below with the owner's actual email.
-- 2. Paste this entire file into Supabase Dashboard -> SQL Editor -> Run.
-- 3. In Supabase Dashboard -> Authentication -> Users -> Add user:
--    create that exact email + password (with "Auto Confirm User" checked).
-- 4. Optional security hardening: Authentication -> Providers -> Email ->
--    disable "Allow new users to sign up" (RLS already blocks non-owners too).
-- ============================================================================

-- 1. Authorized Shop Owners allowlist (blocks any non-owner even if signup is open)
CREATE TABLE IF NOT EXISTS public.shop_owners (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- >>> REPLACE WITH THE OWNER'S LOGIN EMAIL ADDRESS <<<
INSERT INTO public.shop_owners (email)
VALUES ('pranavojha27@gmail.com')
ON CONFLICT (email) DO NOTHING;

-- Helper function checking whether the currently signed-in JWT email is an owner
CREATE OR REPLACE FUNCTION public.is_shop_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.shop_owners
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

ALTER TABLE public.shop_owners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can view owner list" ON public.shop_owners;
CREATE POLICY "Owners can view owner list"
  ON public.shop_owners
  FOR SELECT
  TO authenticated
  USING (public.is_shop_owner());

-- 2. Store Settings (singleton id = 1: rates, making %, GST %, hero slides, gallery, owner showcase photo)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  gold_24k INTEGER NOT NULL DEFAULT 12704,
  gold_22k INTEGER NOT NULL DEFAULT 11645,
  gold_18k INTEGER NOT NULL DEFAULT 9528,
  silver INTEGER NOT NULL DEFAULT 175,
  making_charge_pct NUMERIC(5, 2) NOT NULL DEFAULT 4.00,
  gst_pct NUMERIC(5, 2) NOT NULL DEFAULT 3.00,
  gold_purities JSONB NOT NULL DEFAULT '["18K", "22K", "24K"]'::jsonb,
  silver_percentages JSONB NOT NULL DEFAULT '["80%", "92.5%", "99.9%"]'::jsonb,
  auto_sync_daily BOOLEAN NOT NULL DEFAULT true,
  rate_updated_label TEXT NOT NULL DEFAULT '1 Dec 2026',
  rate_note TEXT NOT NULL DEFAULT 'Indicative Durgapur rates per gram (18K, 22K, 24K Gold & Silver), excluding making charges and GST.',
  our_story_image TEXT NOT NULL DEFAULT 'assets/img/our-story.webp',
  our_story_caption TEXT NOT NULL DEFAULT 'Miley Jewellers · Durgapur, West Bengal',
  hero_slides JSONB NOT NULL DEFAULT '[]'::jsonb,
  gallery_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read store settings" ON public.store_settings;
CREATE POLICY "Public can read store settings"
  ON public.store_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Only shop owner can insert store settings" ON public.store_settings;
CREATE POLICY "Only shop owner can insert store settings"
  ON public.store_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_shop_owner());

DROP POLICY IF EXISTS "Only shop owner can update store settings" ON public.store_settings;
CREATE POLICY "Only shop owner can update store settings"
  ON public.store_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_shop_owner())
  WITH CHECK (public.is_shop_owner());

DROP POLICY IF EXISTS "Only shop owner can delete store settings" ON public.store_settings;
CREATE POLICY "Only shop owner can delete store settings"
  ON public.store_settings
  FOR DELETE
  TO authenticated
  USING (public.is_shop_owner());

-- 3. Jewellery Products Table (Gold, Silver, Bridal, Daily Wear)
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  metal TEXT NOT NULL DEFAULT 'Gold',
  category TEXT NOT NULL DEFAULT 'Gold',
  weight TEXT NOT NULL DEFAULT '10 g',
  purity TEXT NOT NULL DEFAULT '22K Gold',
  fixed_price INTEGER,
  making_charge_pct NUMERIC(5, 2),
  featured BOOLEAN NOT NULL DEFAULT false,
  sample BOOLEAN NOT NULL DEFAULT false,
  image TEXT NOT NULL DEFAULT '',
  hover_image TEXT NOT NULL DEFAULT '',
  image_alt TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 100,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read products" ON public.products;
CREATE POLICY "Public can read products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Only shop owner can insert products" ON public.products;
CREATE POLICY "Only shop owner can insert products"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_shop_owner());

DROP POLICY IF EXISTS "Only shop owner can update products" ON public.products;
CREATE POLICY "Only shop owner can update products"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_shop_owner())
  WITH CHECK (public.is_shop_owner());

DROP POLICY IF EXISTS "Only shop owner can delete products" ON public.products;
CREATE POLICY "Only shop owner can delete products"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (public.is_shop_owner());

-- 4. Public Storage Bucket for Jewellery, Hero, Gallery & Showcase Photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('jewellery-media', 'jewellery-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public can view jewellery media" ON storage.objects;
CREATE POLICY "Public can view jewellery media"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'jewellery-media');

DROP POLICY IF EXISTS "Only shop owner can upload jewellery media" ON storage.objects;
CREATE POLICY "Only shop owner can upload jewellery media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'jewellery-media' AND public.is_shop_owner());

DROP POLICY IF EXISTS "Only shop owner can update jewellery media" ON storage.objects;
CREATE POLICY "Only shop owner can update jewellery media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'jewellery-media' AND public.is_shop_owner())
  WITH CHECK (bucket_id = 'jewellery-media' AND public.is_shop_owner());

DROP POLICY IF EXISTS "Only shop owner can delete jewellery media" ON storage.objects;
CREATE POLICY "Only shop owner can delete jewellery media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'jewellery-media' AND public.is_shop_owner());
