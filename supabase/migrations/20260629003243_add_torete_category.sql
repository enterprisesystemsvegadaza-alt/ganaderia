/*
# Add torete (TT) category for male bovines based on weight

Weight-based classification for MALES:
- hasta 190 kg: ternero (TE)
- hasta 290 kg: novillo (NV)
- hasta 390 kg: torete (TT)
- más de 390 kg: toro (TO)

FEMALES:
- hasta 190 kg: ternera (TN)
- hasta 290 kg: novilla (NV)
- más de 290 kg: vaca (VC)
*/

ALTER TABLE animals DROP CONSTRAINT IF EXISTS animals_category_check;

ALTER TABLE animals ADD CONSTRAINT animals_category_check
  CHECK (category IN ('VC','TN','NV','TE','TO','TT','M',''));