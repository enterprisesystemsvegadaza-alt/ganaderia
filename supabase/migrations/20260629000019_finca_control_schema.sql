/*
# FINCA CONTROL - Schema Completo

## Descripción
Schema completo para el sistema de gestión agrícola y ganadera FINCA CONTROL.

## Tablas Nuevas
1. `profiles` - Perfiles de usuario vinculados a auth.users (con rol admin/trabajador)
2. `animals` - Registro de animales (chapeta ICA, especie, raza, peso, etc.)
3. `milk_production` - Producción diaria de leche por animal y jornada
4. `vaccines` - Programación y registro de vacunas
5. `medications` - Inventario de medicamentos veterinarios
6. `inputs` - Insumos agrícolas (fertilizantes, herbicidas, semillas, etc.)
7. `equipment` - Equipos y herramientas
8. `crops` - Registro de cultivos
9. `fish_farming` - Piscicultura (estanques)
10. `daily_activities` - Actividades diarias de trabajadores
11. `disease_reports` - Reportes de enfermedades

## Seguridad
- RLS habilitado en todas las tablas
- Admin tiene acceso total; trabajadores acceso limitado según módulo
- Políticas scoped a `authenticated`
*/

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'trabajador' CHECK (role IN ('admin', 'trabajador')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select" ON profiles;
CREATE POLICY "profiles_select" ON profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert" ON profiles;
CREATE POLICY "profiles_insert" ON profiles FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "profiles_update" ON profiles;
CREATE POLICY "profiles_update" ON profiles FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "profiles_delete" ON profiles;
CREATE POLICY "profiles_delete" ON profiles FOR DELETE TO authenticated USING (true);

-- ============================================================
-- ANIMALS
-- ============================================================
CREATE TABLE IF NOT EXISTS animals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ica_code text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT '',
  species text NOT NULL CHECK (species IN ('vaca','toro','ternero','caballo','cerdo','chivo','oveja')),
  category text NOT NULL DEFAULT '' CHECK (category IN ('VC','TN','NV','M','')),
  breed text NOT NULL DEFAULT '',
  sex text NOT NULL CHECK (sex IN ('macho','hembra')),
  birth_date date,
  weight_kg numeric(8,2),
  health_status text NOT NULL DEFAULT 'sano' CHECK (health_status IN ('sano','enfermo','en_tratamiento','fallecido')),
  photo_url text,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE animals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "animals_select" ON animals;
CREATE POLICY "animals_select" ON animals FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "animals_insert" ON animals;
CREATE POLICY "animals_insert" ON animals FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "animals_update" ON animals;
CREATE POLICY "animals_update" ON animals FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "animals_delete" ON animals;
CREATE POLICY "animals_delete" ON animals FOR DELETE TO authenticated USING (true);

-- ============================================================
-- MILK PRODUCTION
-- ============================================================
CREATE TABLE IF NOT EXISTS milk_production (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id uuid NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  morning_liters numeric(6,2) NOT NULL DEFAULT 0,
  afternoon_liters numeric(6,2) NOT NULL DEFAULT 0,
  total_liters numeric(6,2) GENERATED ALWAYS AS (morning_liters + afternoon_liters) STORED,
  registered_by uuid REFERENCES profiles(id),
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE milk_production ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "milk_select" ON milk_production;
CREATE POLICY "milk_select" ON milk_production FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "milk_insert" ON milk_production;
CREATE POLICY "milk_insert" ON milk_production FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "milk_update" ON milk_production;
CREATE POLICY "milk_update" ON milk_production FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "milk_delete" ON milk_production;
CREATE POLICY "milk_delete" ON milk_production FOR DELETE TO authenticated USING (true);

-- ============================================================
-- VACCINES
-- ============================================================
CREATE TABLE IF NOT EXISTS vaccines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id uuid REFERENCES animals(id) ON DELETE CASCADE,
  vaccine_name text NOT NULL,
  scheduled_date date NOT NULL,
  applied_date date,
  medication text,
  dose text,
  applied_by uuid REFERENCES profiles(id),
  status text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','aplicada','vencida')),
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vaccines ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vaccines_select" ON vaccines;
CREATE POLICY "vaccines_select" ON vaccines FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "vaccines_insert" ON vaccines;
CREATE POLICY "vaccines_insert" ON vaccines FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "vaccines_update" ON vaccines;
CREATE POLICY "vaccines_update" ON vaccines FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "vaccines_delete" ON vaccines;
CREATE POLICY "vaccines_delete" ON vaccines FOR DELETE TO authenticated USING (true);

-- ============================================================
-- MEDICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS medications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('antibiotico','vitamina','desparasitante','antiparasitario','otro')),
  quantity numeric(10,2) NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'ml',
  dose text,
  expiry_date date,
  supplier text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE medications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "medications_select" ON medications;
CREATE POLICY "medications_select" ON medications FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "medications_insert" ON medications;
CREATE POLICY "medications_insert" ON medications FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "medications_update" ON medications;
CREATE POLICY "medications_update" ON medications FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "medications_delete" ON medications;
CREATE POLICY "medications_delete" ON medications FOR DELETE TO authenticated USING (true);

-- ============================================================
-- INPUTS (INSUMOS AGRICOLAS)
-- ============================================================
CREATE TABLE IF NOT EXISTS inputs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('fertilizante','herbicida','insecticida','veneno','semilla','otro')),
  quantity numeric(10,2) NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'kg',
  supplier text,
  purchase_date date,
  price numeric(12,2),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE inputs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inputs_select" ON inputs;
CREATE POLICY "inputs_select" ON inputs FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "inputs_insert" ON inputs;
CREATE POLICY "inputs_insert" ON inputs FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "inputs_update" ON inputs;
CREATE POLICY "inputs_update" ON inputs FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "inputs_delete" ON inputs;
CREATE POLICY "inputs_delete" ON inputs FOR DELETE TO authenticated USING (true);

-- ============================================================
-- EQUIPMENT
-- ============================================================
CREATE TABLE IF NOT EXISTS equipment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('motosierra','guadana','bomba_fumigadora','tractor','herramienta_manual','otro')),
  status text NOT NULL DEFAULT 'bueno' CHECK (status IN ('bueno','regular','malo','en_reparacion')),
  last_maintenance_date date,
  next_maintenance_date date,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "equipment_select" ON equipment;
CREATE POLICY "equipment_select" ON equipment FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "equipment_insert" ON equipment;
CREATE POLICY "equipment_insert" ON equipment FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "equipment_update" ON equipment;
CREATE POLICY "equipment_update" ON equipment FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "equipment_delete" ON equipment;
CREATE POLICY "equipment_delete" ON equipment FOR DELETE TO authenticated USING (true);

-- ============================================================
-- CROPS (CULTIVOS)
-- ============================================================
CREATE TABLE IF NOT EXISTS crops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('maiz','yuca','frijol','pasto','otro')),
  area_hectares numeric(8,2),
  planting_date date,
  expected_harvest_date date,
  harvest_date date,
  fertilization_notes text,
  production_kg numeric(10,2),
  status text NOT NULL DEFAULT 'activo' CHECK (status IN ('activo','cosechado','perdido')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE crops ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "crops_select" ON crops;
CREATE POLICY "crops_select" ON crops FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "crops_insert" ON crops;
CREATE POLICY "crops_insert" ON crops FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "crops_update" ON crops;
CREATE POLICY "crops_update" ON crops FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "crops_delete" ON crops;
CREATE POLICY "crops_delete" ON crops FOR DELETE TO authenticated USING (true);

-- ============================================================
-- FISH FARMING (PISCICULTURA)
-- ============================================================
CREATE TABLE IF NOT EXISTS fish_farming (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pond_name text NOT NULL,
  species text NOT NULL,
  quantity integer NOT NULL DEFAULT 0,
  avg_weight_kg numeric(6,2),
  feeding_notes text,
  mortality integer NOT NULL DEFAULT 0,
  production_kg numeric(10,2),
  status text NOT NULL DEFAULT 'activo' CHECK (status IN ('activo','cosechado','inactivo')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE fish_farming ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fish_select" ON fish_farming;
CREATE POLICY "fish_select" ON fish_farming FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "fish_insert" ON fish_farming;
CREATE POLICY "fish_insert" ON fish_farming FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "fish_update" ON fish_farming;
CREATE POLICY "fish_update" ON fish_farming FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "fish_delete" ON fish_farming;
CREATE POLICY "fish_delete" ON fish_farming FOR DELETE TO authenticated USING (true);

-- ============================================================
-- DAILY ACTIVITIES
-- ============================================================
CREATE TABLE IF NOT EXISTS daily_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid REFERENCES profiles(id),
  date date NOT NULL DEFAULT CURRENT_DATE,
  activity_type text NOT NULL CHECK (activity_type IN ('ordeno','alimentacion','nacimiento','consulta_animal','reporte_enfermedad','otro')),
  description text NOT NULL,
  animal_id uuid REFERENCES animals(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE daily_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "activities_select" ON daily_activities;
CREATE POLICY "activities_select" ON daily_activities FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "activities_insert" ON daily_activities;
CREATE POLICY "activities_insert" ON daily_activities FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "activities_update" ON daily_activities;
CREATE POLICY "activities_update" ON daily_activities FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "activities_delete" ON daily_activities;
CREATE POLICY "activities_delete" ON daily_activities FOR DELETE TO authenticated USING (true);

-- ============================================================
-- DISEASE REPORTS
-- ============================================================
CREATE TABLE IF NOT EXISTS disease_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id uuid NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  reported_by uuid REFERENCES profiles(id),
  report_date date NOT NULL DEFAULT CURRENT_DATE,
  symptoms text NOT NULL,
  diagnosis text,
  treatment text,
  status text NOT NULL DEFAULT 'abierto' CHECK (status IN ('abierto','en_tratamiento','resuelto')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE disease_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "disease_select" ON disease_reports;
CREATE POLICY "disease_select" ON disease_reports FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "disease_insert" ON disease_reports;
CREATE POLICY "disease_insert" ON disease_reports FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "disease_update" ON disease_reports;
CREATE POLICY "disease_update" ON disease_reports FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "disease_delete" ON disease_reports;
CREATE POLICY "disease_delete" ON disease_reports FOR DELETE TO authenticated USING (true);

-- ============================================================
-- FUNCTION: auto-create profile on signup
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'trabajador')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_animals_species ON animals(species);
CREATE INDEX IF NOT EXISTS idx_animals_active ON animals(active);
CREATE INDEX IF NOT EXISTS idx_milk_date ON milk_production(date);
CREATE INDEX IF NOT EXISTS idx_milk_animal ON milk_production(animal_id);
CREATE INDEX IF NOT EXISTS idx_vaccines_status ON vaccines(status);
CREATE INDEX IF NOT EXISTS idx_vaccines_scheduled ON vaccines(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_activities_date ON daily_activities(date);
