/*
# Add lactation_status to animals and remove name field requirement

1. Adds `lactation_status` column to animals for cows: llenando (pregnant/filling) or parida (freshly calved/lactating)
2. Makes `name` optional (already nullable via default)
3. Adds `group_ref` text column to store the numeric reference from the PDF inventory
*/

ALTER TABLE animals ADD COLUMN IF NOT EXISTS lactation_status text
  CHECK (lactation_status IN ('llenando','parida') OR lactation_status IS NULL);

ALTER TABLE animals ADD COLUMN IF NOT EXISTS ref_number integer;

ALTER TABLE animals ALTER COLUMN name SET DEFAULT '';
