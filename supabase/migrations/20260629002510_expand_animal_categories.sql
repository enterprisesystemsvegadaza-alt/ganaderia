/*
# Expand animal category to include ternero and novillo for machos

The PDF inventory groups bovines into:
- Hembras: VC (vaca), NV (novilla), TN (ternera)
- Machos: TE (ternero), NV (novillo), TO (toro)

1. Drop old category check constraint
2. Add new check constraint with TE, NV, TO, VC, TN, M
3. Update existing M animals to proper subcategory based on weight
*/

ALTER TABLE animals DROP CONSTRAINT IF EXISTS animals_category_check;

ALTER TABLE animals ADD CONSTRAINT animals_category_check
  CHECK (category IN ('VC','TN','NV','TE','TO','M',''));
