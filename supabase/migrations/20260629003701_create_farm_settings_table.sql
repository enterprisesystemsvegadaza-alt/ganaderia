/*
# Farm settings table for customization

Stores farm name, logo URL, and theme configuration.
Only admins can modify these settings.
*/

CREATE TABLE farm_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_name text NOT NULL DEFAULT 'Mi Finca',
  logo_url text,
  primary_color text NOT NULL DEFAULT '#059669',
  secondary_color text NOT NULL DEFAULT '#0f172a',
  accent_color text NOT NULL DEFAULT '#10b981',
  sidebar_style text NOT NULL DEFAULT 'dark' CHECK (sidebar_style IN ('dark', 'light')),
  header_style text NOT NULL DEFAULT 'light' CHECK (header_style IN ('dark', 'light', 'transparent')),
  show_footer boolean NOT NULL DEFAULT true,
  footer_text text DEFAULT 'Derechos reservados © Oscar David Vega Daza',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES profiles(id)
);

-- Single row only
INSERT INTO farm_settings (id) VALUES ('00000000-0000-0000-0000-000000000001');

-- RLS policies
ALTER TABLE farm_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_settings" ON farm_settings FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "update_settings" ON farm_settings FOR UPDATE
  TO authenticated USING (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'))
  WITH CHECK (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'));

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER farm_settings_updated_at
  BEFORE UPDATE ON farm_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();