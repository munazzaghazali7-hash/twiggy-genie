export type SpokenDiet = 'veg' | 'jain' | 'eggetarian' | 'nonveg';
export type ParsedSpokenRestrictions = {
  diet?: SpokenDiet;
  excludeAllergens?: string[];
  clarification?: string;
};

export function parseSpokenRestrictions(message: string): ParsedSpokenRestrictions {
  const text = message.toLowerCase();
  const excludeAllergens = new Set<string>();
  const hasAllergenRestriction = /\b(?:no|without|free of|free from|allergic to|allergy to|intolerant to|exclude|allergen(?:s)?(?: are|:))\b/.test(text);
  const allergenContext = text.match(/\b(?:allergic to|allergy to|intolerant to|allergen(?:s)?(?: are|:)?|free of|free from)\s+([a-z][a-z_-]*)/);
  const knownAllergenWords = new Set(['peanut', 'peanuts', 'groundnut', 'groundnuts', 'nut', 'nuts', 'tree_nut', 'milk', 'dairy', 'lactose', 'egg', 'eggs', 'gluten', 'wheat', 'soy', 'shellfish', 'shrimp', 'prawn', 'prawns']);
  if (allergenContext && !knownAllergenWords.has(allergenContext[1])) return { clarification: allergenContext[1] };
  const plainRestriction = text.match(/\b(?:no|without|free of|free from|exclude)\s+(?:any\s+)?([a-z][a-z_-]*)/);
  if (plainRestriction && !knownAllergenWords.has(plainRestriction[1]) && plainRestriction[1] !== 'added') {
    return { clarification: plainRestriction[1] };
  }
  if (hasAllergenRestriction) {
    if (/\bpeanuts?\b|\bgroundnuts?\b/.test(text)) excludeAllergens.add('peanut');
    if (/\bnuts?\b/.test(text)) {
      excludeAllergens.add('peanut');
      excludeAllergens.add('tree_nut');
    }
    if (/\b(?:milk|dairy|lactose)\b/.test(text)) excludeAllergens.add('dairy');
    if (/\beggs?\b/.test(text)) excludeAllergens.add('egg');
    if (/\bgluten\b|\bwheat\b/.test(text)) excludeAllergens.add('gluten');
    if (/\bsoy\b/.test(text)) excludeAllergens.add('soy');
    if (/\bshellfish\b|\bshrimp\b|\bprawns?\b/.test(text)) excludeAllergens.add('shellfish');
  }

  let diet: SpokenDiet | undefined;
  if (/\bjain\b/.test(text)) diet = 'jain';
  else if (/\beggetarian\b/.test(text)) diet = 'eggetarian';
  else if (/\bnon[\s-]?veg(?:etarian)?\b/.test(text)) diet = 'nonveg';
  else if (/\b(?:veg|vegetarian)\b/.test(text)) diet = 'veg';

  return {
    ...(diet ? { diet } : {}),
    ...(excludeAllergens.size ? { excludeAllergens: [...excludeAllergens].sort() } : {}),
  };
}
