// Help with typing equations: the symbol keys above an answer box, and turning what
// students can type (-> and OH-) into what it means (→ and OH−). Pure functions.

export type SymbolKey = { label: string; insert: string; name: string };

const CHEMISTRY: SymbolKey[] = [
  { label: "→", insert: " → ", name: "reaction arrow" },
  { label: "⇌", insert: " ⇌ ", name: "equilibrium arrow" },
  { label: "+", insert: " + ", name: "plus" },
  { label: "(aq)", insert: "(aq)", name: "aqueous" },
  { label: "(l)", insert: "(l)", name: "liquid" },
  { label: "(g)", insert: "(g)", name: "gas" },
  { label: "(s)", insert: "(s)", name: "solid" },
  { label: "xⁿ", insert: "^", name: "power or charge" },
  { label: "ΔH", insert: "ΔH", name: "delta H" },
  { label: "°C", insert: " °C", name: "degrees Celsius" },
];

const MATHS: SymbolKey[] = [
  { label: "xⁿ", insert: "^", name: "power" },
  { label: "√", insert: "√(", name: "square root" },
  { label: "π", insert: "π", name: "pi" },
  { label: "×", insert: " × ", name: "times" },
  { label: "≤", insert: " ≤ ", name: "less than or equal to" },
  { label: "≥", insert: " ≥ ", name: "greater than or equal to" },
  { label: "±", insert: "±", name: "plus or minus" },
  { label: "logₑ", insert: "logₑ(", name: "natural log" },
  { label: "∫", insert: "∫", name: "integral" },
  { label: "∞", insert: "∞", name: "infinity" },
];

const PHYSICS: SymbolKey[] = [
  { label: "xⁿ", insert: "^", name: "power" },
  { label: "×10ⁿ", insert: " × 10^", name: "times ten to the power" },
  { label: "√", insert: "√(", name: "square root" },
  { label: "Δ", insert: "Δ", name: "delta" },
  { label: "λ", insert: "λ", name: "lambda, wavelength" },
  { label: "γ", insert: "γ", name: "gamma, Lorentz factor" },
  { label: "θ", insert: "θ", name: "theta, angle" },
  { label: "Φ", insert: "Φ", name: "capital phi, magnetic flux" },
  { label: "φ", insert: "φ", name: "phi, work function" },
  { label: "°", insert: "°", name: "degrees" },
];

// The vector and proof work in Specialist needs a few more than Methods.
const SPECIALIST: SymbolKey[] = [
  ...MATHS,
  { label: "θ", insert: "θ", name: "theta, angle" },
  { label: "·", insert: " · ", name: "dot product" },
  { label: "≠", insert: " ≠ ", name: "not equal to" },
];

export type SymbolHelp = { keys: SymbolKey[]; tip: string };

const HELP: Record<string, SymbolHelp> = {
  CHEM34: { keys: CHEMISTRY, tip: "Type formulas normally, like H2O. For a charge use xⁿ, like SO4^2-." },
  METH34: { keys: MATHS, tip: "For a longer power use brackets, like e^(2x)." },
  GENM34: { keys: MATHS, tip: "For a longer power use brackets, like 1.05^(n+1)." },
  SPEC34: { keys: SPECIALIST, tip: "For a longer power use brackets, like e^(2x). Type vectors like 2i - j + 3k." },
  PHYS34: { keys: PHYSICS, tip: "For a power use xⁿ, like 3.0 × 10^8 or m s^-1." },
};

// Null for subjects whose answers are words.
export const symbolHelp = (subjectCode: string): SymbolHelp | null => HELP[subjectCode] ?? null;

// Arrows made of ordinary characters become real ones as the student types.
// "<-" first turns into "<→" when the ">" arrives, so that counts as ⇌ too.
export function replaceArrows(text: string): string {
  return text.replace(/<-{1,2}>|<=>|<→/g, "⇌").replace(/-{1,2}>/g, "→");
}

// For the preview only: a keyboard hyphen at the end of an ion or electron is a minus sign.
// Spaces, the end, a state such as (aq), or the next symbol must follow, so CH3-CH3 isn't a charge.
export function readTyped(text: string): string {
  return replaceArrows(text).replace(/([A-Za-z0-9\])])-(?=$|[\s+,.;/→⇌\])]|\((?:aq|s|l|g)\))/g, "$1−");
}
