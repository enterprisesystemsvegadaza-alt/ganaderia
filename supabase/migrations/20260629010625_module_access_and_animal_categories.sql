-- Module access control: admin can enable/disable modules per role
CREATE TABLE IF NOT EXISTS module_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_key text NOT NULL UNIQUE,
  enabled_for_workers boolean NOT NULL DEFAULT true,
  label text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES profiles(id)
);

INSERT INTO module_access (module_key, label, enabled_for_workers) VALUES
  ('dashboard',    'Inicio',                true),
  ('animals',      'Animales',              true),
  ('milk',         'Produccion de Leche',   true),
  ('vaccines',     'Vacunas',               true),
  ('medications',  'Medicamentos',          true),
  ('inputs',       'Insumos',               true),
  ('equipment',    'Equipos',               true),
  ('crops',        'Cultivos',              true),
  ('fish',         'Piscicultura',          true),
  ('activities',   'Actividades',           true),
  ('diseases',     'Enfermedades',          true),
  ('reports',      'Reportes',              false),
  ('users',        'Usuarios',              false),
  ('settings',     'Configuracion',         false)
ON CONFLICT (module_key) DO NOTHING;

ALTER TABLE module_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_module_access" ON module_access FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "update_module_access" ON module_access FOR UPDATE
  TO authenticated USING (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'))
  WITH CHECK (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'));

-- Animal categories: customizable categories per species
CREATE TABLE IF NOT EXISTS animal_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  label text NOT NULL,
  species text NOT NULL DEFAULT 'all',
  color text NOT NULL DEFAULT '#64748b',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (code, species)
);

INSERT INTO animal_categories (code, label, species, color, is_default) VALUES
  ('VC', 'Vaca',      'vaca',    '#059669', true),
  ('TN', 'Ternera',   'vaca',    '#f59e0b', true),
  ('NV', 'Novilla',   'vaca',    '#0ea5e9', true),
  ('NX', 'Novillo',   'vaca',    '#6366f1', true),
  ('TE', 'Ternero',   'vaca',    '#f97316', true),
  ('TT', 'Torete',    'vaca',    '#ef4444', true),
  ('TO', 'Toro',      'vaca',    '#dc2626', true),
  ('M',  'Macho',     'all',     '#475569', true),
  ('EQ', 'Equino',    'caballo', '#8b5cf6', true),
  ('PO', 'Potro',     'caballo', '#a78bfa', true),
  ('YE', 'Yegua',     'caballo', '#c4b5fd', true),
  ('CH', 'Chivo',     'chivo',   '#84cc16', true),
  ('CA', 'Cabra',     'chivo',   '#a3e635', true),
  ('CE', 'Cerdo',     'cerdo',   '#fb923c', true),
  ('OV', 'Oveja',     'oveja',   '#34d399', true),
  ('CO', 'Cordero',   'oveja',   '#6ee7b7', true)
ON CONFLICT (code, species) DO NOTHING;

ALTER TABLE animal_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_animal_categories" ON animal_categories FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "insert_animal_categories" ON animal_categories FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'));

CREATE POLICY "update_animal_categories" ON animal_categories FOR UPDATE
  TO authenticated USING (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'))
  WITH CHECK (auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin'));

CREATE POLICY "delete_animal_categories" ON animal_categories FOR DELETE
  TO authenticated USING (
    auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
    AND is_default = false
  );

-- Also add new species to the animals table check constraint
ALTER TABLE animals DROP CONSTRAINT IF EXISTS animals_species_check;
ALTER TABLE animals ADD CONSTRAINT animals_species_check
  CHECK (species IN ('vaca','toro','ternero','caballo','cerdo','chivo','oveja','equino','porcino','caprino','ovino','otro'));
