-- Create telegram_settings table for admin-configurable Telegram credentials
CREATE TABLE public.telegram_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_token TEXT,
  chat_id TEXT,
  is_enabled BOOLEAN DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.telegram_settings ENABLE ROW LEVEL SECURITY;

-- Only admins can view settings
CREATE POLICY "Admins can view telegram settings"
ON public.telegram_settings
FOR SELECT
USING (public.has_admin_role(auth.uid()));

-- Only admins can update settings
CREATE POLICY "Admins can update telegram settings"
ON public.telegram_settings
FOR UPDATE
USING (public.has_admin_role(auth.uid()));

-- Only admins can insert settings
CREATE POLICY "Admins can insert telegram settings"
ON public.telegram_settings
FOR INSERT
WITH CHECK (public.has_admin_role(auth.uid()));

-- Insert default row
INSERT INTO public.telegram_settings (bot_token, chat_id, is_enabled)
VALUES (NULL, NULL, false);

-- Add trigger for updated_at
CREATE TRIGGER update_telegram_settings_updated_at
BEFORE UPDATE ON public.telegram_settings
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();