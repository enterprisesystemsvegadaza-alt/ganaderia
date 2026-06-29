-- Module themes table for per-module design customization
-- Each module can have its own card style, colors, spacing, grid layout, etc.

CREATE TABLE module_themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_key text NOT NULL UNIQUE,
  -- Card styling
  card_radius text NOT NULL DEFAULT '1rem',
  card_padding text NOT NULL DEFAULT '1.5rem',
  card_border_color text NOT NULL DEFAULT '#e2e8f0',
  card_bg_color text NOT NULL DEFAULT '#ffffff',
  card_shadow text NOT NULL DEFAULT 'sm',
  -- Grid layout
  grid_columns text NOT NULL DEFAULT '4',
  grid_gap text NOT NULL DEFAULT '1rem',
  -- Typography
  heading_size text NOT NULL DEFAULT '1.5rem',
  heading_color text NOT NULL DEFAULT '#1e293b',
  body_text_size text NOT NULL DEFAULT '0.875rem',
  body_text_color text NOT NULL DEFAULT '#64748b',
  -- Accent / button color
  accent_color text NOT NULL DEFAULT '#059669',
  -- Table style
  table_header_bg text NOT NULL DEFAULT '#f8fafc',
  table_row_hover_bg text NOT NULL DEFAULT '#f8fafc',
  -- Layout density
  density text NOT NULL DEFAULT 'normal' CHECK (density IN ('compact', 'normal', 'comfortable')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES profiles(id)
);

-- Insert default themes for all modules
INSERT INTO module_themes (module_key) VALUES
  ('dashboard'), ('animals'), ('milk'), ('vaccines'), ('medications'),
  ('inputs'), ('equipment'), ('crops'), ('fish'), ('activities'),
  ('diseases'), ('reports'), ('users'), ('settings')
ON CONFLICT (module_key) DO NOTHING;

-- RLS policies
ALTER TABLE module_themes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_module_themes" ON module_themes FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "update_module_themes" ON module_themes FOR UPDATE
  TO authenticated USING (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'))
  WITH CHECK (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'));

CREATE POLICY "insert_module_themes" ON module_themes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'));

-- Trigger for updated_at
CREATE TRIGGER module_themes_updated_at
  BEFORE UPDATE ON module_themes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
