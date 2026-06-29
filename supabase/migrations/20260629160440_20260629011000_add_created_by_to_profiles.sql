/*
# Agregar created_by a profiles y mejorar trigger de creación

## Descripción
Este migration agrega la columna `created_by` a la tabla `profiles` para registrar
qué administrador creó a cada usuario. También mejora el trigger `handle_new_user`
para que lea `created_by` y `active` de los metadatos del usuario, eliminando
la necesidad de un upsert adicional desde el frontend.

## Cambios
1. Nueva columna `created_by` en `profiles` (referencia a otro perfil/admin)
2. Modificación del trigger `handle_new_user` para leer campos adicionales
3. Se mantiene `ON CONFLICT (id) DO NOTHING` para evitar duplicados
*/

-- Agregar columna created_by si no existe
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES profiles(id) ON DELETE SET NULL;

-- Actualizar la función del trigger para leer created_by y active de metadata
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role, active, created_by)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'trabajador'),
    COALESCE(NEW.raw_user_meta_data->>'active', 'true')::boolean,
    NULLIF(NEW.raw_user_meta_data->>'created_by', '')::uuid
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
