// -----------------------------------------------------------------------------
// Food groups — the fixed, neutral v1 list
// -----------------------------------------------------------------------------
// `value` is what's stored in day_entries.food_groups (snake_case, stable).
// `label` is what the user sees (can be reworded any time without a migration).
// The database has a CHECK constraint with the same values, so the two must
// stay in sync. Change both together.
//
// Deliberately: no "junk food" group, no calories. Variety, not judgement.
// -----------------------------------------------------------------------------
export const FOOD_GROUPS = [
  { value: 'vegetables', label: 'Vegetables', emoji: '🥦' },
  { value: 'fruit', label: 'Fruit', emoji: '🍎' },
  { value: 'whole_grains', label: 'Whole grains', emoji: '🌾' },
  { value: 'legumes', label: 'Legumes', emoji: '🫘' },
  { value: 'nuts_seeds', label: 'Nuts & seeds', emoji: '🥜' },
  { value: 'fish', label: 'Fish', emoji: '🐟' },
  { value: 'meat_eggs', label: 'Meat & eggs', emoji: '🥚' },
  { value: 'dairy_alternatives', label: 'Dairy / alternatives', emoji: '🥛' },
] as const // `as const` keeps the exact string values as types

// A union type of the allowed values: 'vegetables' | 'fruit' | ...
export type FoodGroup = (typeof FOOD_GROUPS)[number]['value']
