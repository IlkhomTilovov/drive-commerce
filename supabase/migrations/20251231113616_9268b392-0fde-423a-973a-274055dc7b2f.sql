-- Create enum types
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator');
CREATE TYPE public.stock_movement_type AS ENUM ('in', 'out');
CREATE TYPE public.stock_out_reason AS ENUM ('sale', 'damaged', 'transfer', 'other');

-- Create admins table with roles
CREATE TABLE public.admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Create brands table
CREATE TABLE public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  logo_url TEXT,
  description_uz TEXT,
  description_ru TEXT,
  description_en TEXT,
  seo_title_uz TEXT,
  seo_title_ru TEXT,
  seo_title_en TEXT,
  seo_description_uz TEXT,
  seo_description_ru TEXT,
  seo_description_en TEXT,
  slug TEXT UNIQUE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create categories table
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_uz TEXT,
  description_ru TEXT,
  description_en TEXT,
  seo_title_uz TEXT,
  seo_title_ru TEXT,
  seo_title_en TEXT,
  seo_description_uz TEXT,
  seo_description_ru TEXT,
  seo_description_en TEXT,
  slug TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, slug)
);

-- Create products table
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE CASCADE NOT NULL,
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  purchase_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  selling_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 0,
  min_stock_level INTEGER NOT NULL DEFAULT 5,
  images TEXT[] DEFAULT '{}',
  description_uz TEXT,
  description_ru TEXT,
  description_en TEXT,
  seo_title_uz TEXT,
  seo_title_ru TEXT,
  seo_title_en TEXT,
  seo_description_uz TEXT,
  seo_description_ru TEXT,
  seo_description_en TEXT,
  slug TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (category_id, slug)
);

-- Create stock movements table
CREATE TABLE public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE NOT NULL,
  movement_type stock_movement_type NOT NULL,
  quantity INTEGER NOT NULL,
  purchase_price DECIMAL(12, 2),
  supplier TEXT,
  reason stock_out_reason,
  comment TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create site content table for inline editing
CREATE TABLE public.site_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_key TEXT UNIQUE NOT NULL,
  content_uz TEXT,
  content_ru TEXT,
  content_en TEXT,
  content_type TEXT DEFAULT 'text',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id)
);

-- Enable RLS on all tables
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check admin role
CREATE OR REPLACE FUNCTION public.has_admin_role(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles
    WHERE user_id = _user_id
  )
$$;

-- RLS Policies for admin_roles (only admins can manage)
CREATE POLICY "Admins can view all roles"
  ON public.admin_roles FOR SELECT
  TO authenticated
  USING (public.has_admin_role(auth.uid()));

-- RLS Policies for brands (public read, admin write)
CREATE POLICY "Anyone can view active brands"
  ON public.brands FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage brands"
  ON public.brands FOR ALL
  TO authenticated
  USING (public.has_admin_role(auth.uid()))
  WITH CHECK (public.has_admin_role(auth.uid()));

-- RLS Policies for categories (public read, admin write)
CREATE POLICY "Anyone can view active categories"
  ON public.categories FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.has_admin_role(auth.uid()))
  WITH CHECK (public.has_admin_role(auth.uid()));

-- RLS Policies for products (public read, admin write)
CREATE POLICY "Anyone can view active products"
  ON public.products FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL
  TO authenticated
  USING (public.has_admin_role(auth.uid()))
  WITH CHECK (public.has_admin_role(auth.uid()));

-- RLS Policies for stock_movements (admin only)
CREATE POLICY "Admins can view stock movements"
  ON public.stock_movements FOR SELECT
  TO authenticated
  USING (public.has_admin_role(auth.uid()));

CREATE POLICY "Admins can manage stock movements"
  ON public.stock_movements FOR INSERT
  TO authenticated
  WITH CHECK (public.has_admin_role(auth.uid()));

-- RLS Policies for site_content (public read, admin write)
CREATE POLICY "Anyone can view site content"
  ON public.site_content FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage site content"
  ON public.site_content FOR ALL
  TO authenticated
  USING (public.has_admin_role(auth.uid()))
  WITH CHECK (public.has_admin_role(auth.uid()));

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at triggers
CREATE TRIGGER set_brands_updated_at
  BEFORE UPDATE ON public.brands
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_site_content_updated_at
  BEFORE UPDATE ON public.site_content
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Create function to update product quantity on stock movement
CREATE OR REPLACE FUNCTION public.update_product_quantity()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.movement_type = 'in' THEN
    UPDATE public.products
    SET quantity = quantity + NEW.quantity
    WHERE id = NEW.product_id;
  ELSIF NEW.movement_type = 'out' THEN
    UPDATE public.products
    SET quantity = quantity - NEW.quantity
    WHERE id = NEW.product_id AND quantity >= NEW.quantity;
    
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient stock quantity';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_stock_movement
  AFTER INSERT ON public.stock_movements
  FOR EACH ROW EXECUTE FUNCTION public.update_product_quantity();

-- Insert default site content
INSERT INTO public.site_content (content_key, content_uz, content_ru, content_en, content_type) VALUES
  ('hero_title', 'Premium Avtomobil Ehtiyot Qismlari', 'Премиум Автозапчасти', 'Premium Auto Spare Parts', 'text'),
  ('hero_subtitle', 'Sifatli ehtiyot qismlar bilan avtomobilingizni yangilang', 'Обновите свой автомобиль качественными запчастями', 'Upgrade your vehicle with quality spare parts', 'text'),
  ('about_title', 'Biz haqimizda', 'О нас', 'About Us', 'text'),
  ('about_text', 'Biz avtomobil ehtiyot qismlari sohasida 10 yillik tajribaga egamiz', 'Мы имеем 10-летний опыт в сфере автозапчастей', 'We have 10 years of experience in auto spare parts', 'text'),
  ('contact_phone', '+998 90 123 45 67', '+998 90 123 45 67', '+998 90 123 45 67', 'text'),
  ('contact_email', 'info@autoparts.uz', 'info@autoparts.uz', 'info@autoparts.uz', 'text'),
  ('contact_address', 'Toshkent, Oʻzbekiston', 'Ташкент, Узбекистан', 'Tashkent, Uzbekistan', 'text'),
  ('footer_text', '© 2025 AutoParts. Barcha huquqlar himoyalangan.', '© 2025 AutoParts. Все права защищены.', '© 2025 AutoParts. All rights reserved.', 'text');