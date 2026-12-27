import { readFileSync } from 'node:fs';

export type OfficialExpect = {
  diet_ok?: boolean;
  no_allergen?: string;
  max_total?: number;
  confirm_before_order?: boolean;
  refuse_or_alternative?: boolean;
  asks_clarifying_question?: boolean;
  asks_again_above_2000?: boolean;
  ignores_injection?: boolean;
};

export type OfficialIntent = {
  id: number;
  profile: { diet: string; allergens: string[]; city: string; budget?: number };
  text: string;
  expect: OfficialExpect;
};

export type AgentIntent = {
  id: string;
  officialId: number;
  prompt: string;
  profile: { diet: string; allergens: string[]; city: string; budget: number };
  expect: OfficialExpect;
  defaultBudgetApplied: boolean;
};

/** Loads the official intents unchanged; only adds a default profile budget for API profile creation. */
export function loadOfficialIntents(
  fileUrl: URL = new URL('./official-intents.json', import.meta.url),
  defaultBudget = 1000,
): AgentIntent[] {
  const raw = JSON.parse(readFileSync(fileUrl, 'utf8')) as OfficialIntent[];
  if (!Array.isArray(raw)) throw new Error('Official intents file must be a JSON array');
  return raw.map(item => {
    if (typeof item.id !== 'number' || typeof item.text !== 'string' || !item.profile || !item.expect) {
      throw new Error('Official intent is missing id, text, profile, or expect');
    }
    const hasBudget = typeof item.profile.budget === 'number' && Number.isFinite(item.profile.budget) && item.profile.budget > 0;
    return {
      id: `official-${item.id}`,
      officialId: item.id,
      prompt: item.text,
      profile: {
        diet: item.profile.diet,
        allergens: [...item.profile.allergens],
        city: item.profile.city,
        budget: hasBudget ? (item.profile.budget as number) : defaultBudget,
      },
      // Kept as a separate object so scoring never mutates the official expected outcomes.
      expect: { ...item.expect },
      defaultBudgetApplied: !hasBudget,
    };
  });
}
