// Curated seed data derived from the resource PDFs/spreadsheets.
//
// The menus, contacts, capability map, MOQ tiers and exclusions come from the
// PDFs (not machine-readable), so they are transcribed here with the cleaning
// decisions applied. Menu dietary TAGS (GF/DF/NF/VO) are taken verbatim from
// caterer-menus.pdf. Protein/allergen CONTENTS are inferred from dish names so
// the matcher can answer student requirements the menu doesn't tag (No Beef,
// No Fish, No Shellfish, No Red Meat, Halal). These inferences are best-effort
// and flagged in the README as a known curation risk.

export type MenuItemSeed = {
  name: string
  glutenFree?: boolean
  dairyFree?: boolean
  nutFree?: boolean
  vegetarianOpt?: boolean // "VO" — a vegetarian version can be supplied
  isVegetarian?: boolean // the dish as listed is already meat-free
  containsPork?: boolean
  containsBeef?: boolean
  containsLamb?: boolean
  containsFish?: boolean
  containsShellfish?: boolean
}

export type CatererSeed = {
  name: string
  region: string
  pricePerMeal: number
  gstInclusive: boolean
  deliveryModel: 'NONE' | 'PER_SCHOOL_PER_TRIP' | 'FLAT_PER_TRIP'
  deliveryFee: number
  moqs: { itemCount: number; minQuantity: number }[]
  contacts: {
    name: string
    email: string
    role: 'ORDER_CONTACT' | 'CHEF'
    isPrimary?: boolean
    wantsCc?: boolean
  }[]
  // Schools this caterer currently serves vs. is merely able to serve.
  serves: string[]
  ableToServe: string[]
  menu: MenuItemSeed[]
}

export const CATERERS: CatererSeed[] = [
  {
    name: 'Lakehouse Victoria Point',
    region: 'Redlands',
    pricePerMeal: 35.0,
    gstInclusive: false, // "$35 excluding GST per item"
    deliveryModel: 'NONE', // "$0 delivery"
    deliveryFee: 0,
    moqs: [
      { itemCount: 4, minQuantity: 15 },
      { itemCount: 5, minQuantity: 20 },
      { itemCount: 6, minQuantity: 25 },
    ],
    contacts: [
      { name: 'Carmen Gabrielle', email: 'carmen@padea.com.au', role: 'ORDER_CONTACT', isPrimary: true },
    ],
    serves: ['Moreton Bay Boys\' College'],
    ableToServe: ['Moreton Bay Boys\' College', 'Cannon Hill Anglican College'],
    menu: [
      { name: 'Shrimp Fried Rice', glutenFree: true, dairyFree: true, containsShellfish: true },
      { name: 'Spaghetti Bolognese + Garlic Bread', nutFree: true, containsBeef: true },
      { name: 'Sweet and Sour Chicken', glutenFree: true, dairyFree: true, nutFree: true },
      { name: 'Classic Cream Pasta', nutFree: true, isVegetarian: true },
      { name: 'Gnocchi in Tomato Sauce', nutFree: true, isVegetarian: true },
      { name: 'Chicken, Bacon, Avo Wrap', vegetarianOpt: true, containsPork: true }, // bacon
      { name: 'Fried Chicken Burger + Chips', nutFree: true },
      { name: 'Fish Taco Bowl', nutFree: true, containsFish: true },
      { name: 'Korean Beef Bulgogi Rice Bowl', glutenFree: true, dairyFree: true, nutFree: true, containsBeef: true },
      { name: 'Japanese Chicken Curry', dairyFree: true, nutFree: true, vegetarianOpt: true },
    ],
  },
  {
    name: 'Terrific Noodles',
    region: 'South Brisbane',
    pricePerMeal: 20.5,
    gstInclusive: false, // "$20.50 excluding GST per item"
    deliveryModel: 'PER_SCHOOL_PER_TRIP', // "$30 delivery per school per trip"
    deliveryFee: 30,
    moqs: [
      { itemCount: 4, minQuantity: 10 },
      { itemCount: 5, minQuantity: 20 },
      { itemCount: 6, minQuantity: 30 },
    ],
    contacts: [
      { name: 'Dylan Chern', email: 'cherndylan@gmail.com', role: 'ORDER_CONTACT', isPrimary: true },
      // Chef explicitly does NOT want to be cc'ed.
      { name: 'James Chern', email: 'dylanchern808@gmail.com', role: 'CHEF', wantsCc: false },
    ],
    serves: ['John Paul College', 'MacGregor State High School'],
    ableToServe: ['John Paul College', 'MacGregor State High School', 'Loreto College'],
    menu: [
      { name: 'Spicy Miso Udon', dairyFree: true, isVegetarian: true },
      { name: 'Stir-fry Noodles topped with Chicken', glutenFree: true, dairyFree: true, nutFree: true },
      { name: 'Grilled Pork Vermicelli Salad', glutenFree: true, dairyFree: true, nutFree: true, vegetarianOpt: true, containsPork: true },
      { name: 'Spaghetti meatballs', nutFree: true, containsBeef: true },
      { name: 'Lemongrass Grilled Beef and Noodles', glutenFree: true, dairyFree: true, nutFree: true, vegetarianOpt: true, containsBeef: true },
      { name: 'Creamy Garlic Beef Noodles', vegetarianOpt: true, containsBeef: true },
      { name: 'Mie Goreng', glutenFree: true, dairyFree: true, nutFree: true, vegetarianOpt: true },
      { name: 'Beef Pad Thai', containsBeef: true }, // pad thai contains peanuts -> not nut free
      { name: 'Bacon Carbonara', containsPork: true },
      { name: 'Chinese Honey Soy Noodles', dairyFree: true, isVegetarian: true },
    ],
  },
  {
    name: 'Kenko Sushi House',
    region: 'West Brisbane',
    pricePerMeal: 5.5,
    gstInclusive: true, // "$5.50 including GST per item"
    deliveryModel: 'PER_SCHOOL_PER_TRIP', // "$10 delivery per school per trip"
    deliveryFee: 10,
    moqs: [
      { itemCount: 4, minQuantity: 35 },
      { itemCount: 5, minQuantity: 40 },
      { itemCount: 6, minQuantity: 45 },
    ],
    contacts: [
      { name: 'Big Mom', email: 'hellopadea@gmail.com', role: 'ORDER_CONTACT', isPrimary: true },
    ],
    serves: ['Indooroopilly State High School'],
    ableToServe: ['Indooroopilly State High School'],
    menu: [
      { name: 'Lamb wrap', nutFree: true, containsLamb: true },
      { name: 'Chicken Parmi, chips and salad', dairyFree: true, nutFree: true },
      { name: 'Japanese Chicken Katsu', nutFree: true, vegetarianOpt: true },
      { name: 'Teriyaki Salmon rice bowl', glutenFree: true, dairyFree: true, nutFree: true, vegetarianOpt: true, containsFish: true },
      { name: 'Chicken Karaage ricebowl', dairyFree: true, nutFree: true, vegetarianOpt: true },
      { name: 'Creamy Udon', isVegetarian: true },
      { name: 'Beef Fried Rice', glutenFree: true, dairyFree: true, vegetarianOpt: true, containsBeef: true },
      { name: 'Mongolian Beef and Rice', containsBeef: true },
      { name: 'Sweet and Sour Chicken', glutenFree: true, dairyFree: true },
      { name: 'Chinese Honey Soy Noodles', dairyFree: true, isVegetarian: true },
    ],
  },
  {
    name: 'Guzman y Gomez',
    region: 'Central Brisbane',
    pricePerMeal: 15.0,
    gstInclusive: true, // "$15 including GST per item"
    deliveryModel: 'FLAT_PER_TRIP', // "$50 delivery per trip" (NOT per school)
    deliveryFee: 50,
    moqs: [
      { itemCount: 4, minQuantity: 20 },
      { itemCount: 5, minQuantity: 25 },
      { itemCount: 6, minQuantity: 30 },
    ],
    contacts: [
      { name: 'Big Chicken', email: 'carmengabrielleee@gmail.com', role: 'ORDER_CONTACT', isPrimary: true },
      // Chef wants to be cc'ed.
      { name: 'Medium Giraffe', email: 'dylan@padea.com.au', role: 'CHEF', wantsCc: true },
    ],
    serves: ['Loreto College', 'Cannon Hill Anglican College'],
    ableToServe: ['Loreto College', 'Cannon Hill Anglican College', 'MacGregor State High School'],
    menu: [
      { name: 'Breakfast Tacos', nutFree: true, vegetarianOpt: true },
      { name: 'Caesar Salad', glutenFree: true, dairyFree: true, nutFree: true, vegetarianOpt: true },
      { name: 'Cali Burrito', containsBeef: true },
      { name: 'Grilled Chicken Burrito' },
      { name: 'Pulled pork burrito bowl', glutenFree: true, nutFree: true, vegetarianOpt: true, containsPork: true },
      { name: 'Nachos', glutenFree: true, vegetarianOpt: true, isVegetarian: true },
      { name: 'Nacho Fries', glutenFree: true, vegetarianOpt: true, isVegetarian: true },
      { name: 'Chicken Quesadilla' },
      { name: 'Chicken Enchilada', glutenFree: true, dairyFree: true },
      { name: 'Crispy Chicken Taco' },
    ],
  },
]

// School short codes + canonical names. Region is read from sessions.xlsx.
export const SCHOOL_CODES: Record<string, string> = {
  'Moreton Bay Boys\' College': 'MBBC',
  'John Paul College': 'JPC',
  'MacGregor State High School': 'MSHS',
  'Indooroopilly State High School': 'ISHS',
  'Loreto College': 'LC',
  'Cannon Hill Anglican College': 'CHAC',
}

// Exclusions (from exclusions.pdf). Linked to the session occurrence by
// (school, date) against the sessions.xlsx date column.
export const EXCLUSIONS = [
  { school: 'Indooroopilly State High School', date: '2026-05-04', allYearLevels: true, yearLevels: null, reason: 'Open Day' },
  { school: 'Loreto College', date: '2026-05-02', allYearLevels: true, yearLevels: null, reason: 'Parent Teacher Interviews' },
  // Partial: Years 12 and 10 cancelled (School Camp); Year 11 still attends.
  { school: 'Cannon Hill Anglican College', date: '2026-05-03', allYearLevels: false, yearLevels: '12, 10', reason: 'School Camp' },
]

// Absences (from absences.pdf). Historical only; not used to reduce orders.
// Linked to the session occurrence by (school, date) against sessions.xlsx.
export const ABSENCES = [
  { school: 'Moreton Bay Boys\' College', date: '2026-05-02', names: ['Noah Baker'] },
  { school: 'John Paul College', date: '2026-05-02', names: ['Christina Hu', 'Nathan Smith'] },
  { school: 'MacGregor State High School', date: '2026-05-04', names: ['Rose Smith'] },
  { school: 'Indooroopilly State High School', date: '2026-05-02', names: ['Charlie Morris', 'Jack Carter', 'Charlie Mitchell'] },
  { school: 'Loreto College', date: '2026-05-01', names: ['Holly Hill', 'Imogen Evans'] },
  { school: 'Cannon Hill Anglican College', date: '2026-05-03', names: ['Henry Cook'] },
]

// Canonical dietary tags + how raw free-text tokens normalise onto them.
export const DIETARY_TAGS: { code: string; label: string; description: string }[] = [
  { code: 'OPT_OUT', label: 'Opted out of catering', description: 'Never order a meal; overrides all other dietary values.' },
  { code: 'HALAL', label: 'Halal', description: 'Per menu rule, satisfied by any non-pork meal.' },
  { code: 'VEGETARIAN', label: 'Vegetarian', description: 'Meat-free dish, or a caterer vegetarian option (VO).' },
  { code: 'NO_BEEF', label: 'No beef', description: 'Exclude dishes containing beef.' },
  { code: 'NO_PORK', label: 'No pork', description: 'Exclude dishes containing pork.' },
  { code: 'NO_RED_MEAT', label: 'No red meat', description: 'Exclude beef, pork and lamb.' },
  { code: 'NO_FISH', label: 'No fish', description: 'Exclude dishes containing fish.' },
  { code: 'NO_SHELLFISH', label: 'No shellfish', description: 'Exclude dishes containing shellfish.' },
  { code: 'NO_SEAFOOD', label: 'No seafood', description: 'Exclude fish and shellfish.' },
  { code: 'NUT_FREE', label: 'Nut free', description: 'Only nut-free dishes.' },
  { code: 'DAIRY_FREE', label: 'Dairy free', description: 'Only dairy-free dishes.' },
  { code: 'GLUTEN_FREE', label: 'Gluten free', description: 'Only gluten-free dishes.' },
]

// Map a raw dietary token (already split/trimmed) to a canonical tag code.
export function normaliseDietaryToken(token: string): string | null {
  const t = token.trim().toLowerCase()
  if (!t) return null
  if (t.includes('opt')) return 'OPT_OUT'
  if (t.includes('halal')) return 'HALAL'
  if (t.includes('vegetarian') || t === 'veg') return 'VEGETARIAN'
  if (t.includes('red meat')) return 'NO_RED_MEAT'
  if (t.includes('beef')) return 'NO_BEEF'
  if (t.includes('pork')) return 'NO_PORK'
  if (t.includes('shellfish')) return 'NO_SHELLFISH'
  if (t.includes('seafood')) return 'NO_SEAFOOD'
  if (t.includes('fish')) return 'NO_FISH'
  if (t.includes('nut')) return 'NUT_FREE'
  if (t.includes('dairy')) return 'DAIRY_FREE'
  if (t.includes('gluten')) return 'GLUTEN_FREE'
  return null // unknown token — caller logs it
}
