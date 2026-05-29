// Maps a student's normalised dietary tags to the menu items they can safely eat.
// Menu items carry explicit dietary attributes (see prisma/seed-data.ts).

export type DietFlags = {
  glutenFree: boolean
  dairyFree: boolean
  nutFree: boolean
  vegetarianOpt: boolean
  isVegetarian: boolean
  containsPork: boolean
  containsBeef: boolean
  containsLamb: boolean
  containsFish: boolean
  containsShellfish: boolean
}

// Does a single menu item satisfy one dietary requirement code?
export function itemSafeForTag(item: DietFlags, code: string): boolean {
  switch (code) {
    case 'OPT_OUT':
      return true // opt-out is handled before matching (no meal ordered at all)
    case 'HALAL':
      return !item.containsPork // menu rule: all non-pork meals are halal
    case 'VEGETARIAN':
      return item.isVegetarian || item.vegetarianOpt
    case 'NO_BEEF':
      return !item.containsBeef
    case 'NO_PORK':
      return !item.containsPork
    case 'NO_RED_MEAT':
      return !item.containsBeef && !item.containsPork && !item.containsLamb
    case 'NO_FISH':
      return !item.containsFish
    case 'NO_SHELLFISH':
      return !item.containsShellfish
    case 'NO_SEAFOOD':
      return !item.containsFish && !item.containsShellfish
    case 'NUT_FREE':
      return item.nutFree
    case 'DAIRY_FREE':
      return item.dairyFree
    case 'GLUTEN_FREE':
      return item.glutenFree
    default:
      return true // unknown code: don't over-restrict (logged at seed time)
  }
}

// A student needs an item that satisfies ALL of their requirements.
export function itemSafeForTags(item: DietFlags, codes: string[]): boolean {
  return codes.every((c) => itemSafeForTag(item, c))
}
