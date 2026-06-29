/*
# Separate novilla and novillo categories

New categories for bovines:
- Machos: TE (ternero), NX (novillo), TT (torete), TO (toro)
- Hembras: TN (ternera), NV (novilla), VC (vaca)
*/

ALTER TABLE animals DROP CONSTRAINT IF EXISTS animals_category_check;

ALTER TABLE animals ADD CONSTRAINT animals_category_check
  CHECK (category IN ('VC','TN','NV','NX','TE','TT','TO','M',''));

-- Update existing NV (novilla/novillo) records based on sex
UPDATE animals SET category = 'NX' WHERE category = 'NV' AND sex = 'macho';