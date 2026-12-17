// Turns the plain-text science in questions into subscripts and superscripts,
// for display only: CO2, SO4^2−, Cu2+, 13C NMR, g^-1, e^(−x), T_A.
// Pure functions. When a piece of text isn't clearly science, it's left alone
// (e.g. "C2" for a carbon's number, "P1" for a product).

export type ScienceNode = string | { as: "sub" | "sup"; nodes: ScienceNode[] };

const ELEMENTS = new Set(
  (
    "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr " +
    "Rb Sr Y Zr Mo Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce W Os Ir Pt Au Hg Tl Pb Bi U " +
    "R" // "R" stands for the rest of an organic molecule.
  ).split(" "),
);
// Elements that really come as molecules; any other lone "C2" or "P1" is a label.
const MOLECULES = new Set(["H2", "N2", "O2", "O3", "F2", "Cl2", "Br2", "I2", "P4", "S8"]);
const SIMPLE_IONS = new Set(["H+", "Li+", "Na+", "K+", "Ag+", "Cu+", "F−", "Cl−", "Br−", "I−"]);
// With more than one element, "+" is nearly always just a plus sign. These are the real ions.
const POSITIVE_IONS = /(^|[^A-Za-z])H3O$|NH[34]$/;

const isLetter = (c: string | undefined) => c !== undefined && /[A-Za-z]/.test(c);
const isWordChar = (c: string | undefined) => c !== undefined && /[A-Za-z0-9√]/.test(c);
const sub = (text: string): ScienceNode => ({ as: "sub", nodes: [text] });
const sup = (text: string): ScienceNode => ({ as: "sup", nodes: [text] });

type Formula = { end: number; nodes: ScienceNode[]; atoms: number; digits: boolean };

// Reads a formula such as CH3(CH2)7COOH from position i, or null if there isn't one.
function readFormula(text: string, i: number): Formula | null {
  const nodes: ScienceNode[] = [];
  let atoms = 0;
  let digits = false;
  const start = i;
  for (;;) {
    let part: ScienceNode[] | null = null;
    let end = i;
    const two = text.slice(i, i + 2);
    if (two.length === 2 && ELEMENTS.has(two)) [part, end] = [[two], i + 2];
    else if (ELEMENTS.has(text[i])) [part, end] = [[text[i]], i + 1];
    if (part) atoms++;
    else if (text[i] === "(") {
      // A group counts if it's a whole formula, e.g. (CH2) or (37Cl).
      const isotope = /^(35|37)(?=Cl\))/.exec(text.slice(i + 1))?.[0] ?? "";
      const inner = readFormula(text, i + 1 + isotope.length);
      if (inner && text[inner.end] === ")") {
        part = ["(", ...(isotope ? [sup(isotope)] : []), ...inner.nodes, ")"];
        end = inner.end + 1;
        atoms += inner.atoms;
        digits ||= inner.digits;
      }
    }
    if (!part) break;
    const count = /^\d+/.exec(text.slice(end))?.[0];
    nodes.push(...part);
    if (count) {
      nodes.push(sub(count));
      digits = true;
      end += count.length;
    }
    i = end;
  }
  // Stopped in the middle of a word: it wasn't a formula after all.
  if (i === start || isLetter(text[i])) return null;
  return { end: i, nodes, atoms, digits };
}

// A formula with its charge, or null if it should stay as plain text.
function readChemistry(text: string, i: number): { end: number; nodes: ScienceNode[] } | null {
  const formula = readFormula(text, i);
  if (!formula) return null;
  const { end, nodes, atoms, digits } = formula;
  const raw = text.slice(i, end);
  const rest = text.slice(end);

  // Written with ^, e.g. SO4^2−
  const caret = /^\^(\d*[+−-])(?![A-Za-z0-9√(])|^\^(\d*[+−-])(?=\((?:aq|s|l|g)\))/.exec(rest);
  if (caret) return { end: end + caret[0].length, nodes: [...nodes, sup((caret[1] ?? caret[2]).replace("-", "−"))] };

  const sign = /^[+−]/.test(rest) && !isWordChar(rest[1]) ? rest[0] : "";
  // One element: Cu2+ and Al3+ are charges, not "two coppers". (H2+ is a sloppy plus.)
  const single = /^([A-Z][a-z]?)(\d*)$/.exec(raw);
  if (single) {
    const [, symbol, number] = single;
    if (raw === "I3" && sign === "−") return { end: end + 1, nodes: [...nodes, sup(sign)] };
    if (sign && number && !(sign === "+" && MOLECULES.has(raw)))
      return { end: end + 1, nodes: [symbol, sup(number + sign)] };
    if (sign && !number && SIMPLE_IONS.has(symbol + sign)) return { end: end + 1, nodes: [symbol, sup(sign)] };
    return MOLECULES.has(raw) ? { end, nodes } : null;
  }
  if (raw === "FeSCN2" && sign === "+") return { end: end + 1, nodes: ["FeSCN", sup("2+")] };
  if (sign === "−" && atoms > 1) return { end: end + 1, nodes: [...nodes, sup(sign)] };
  if (sign === "+" && POSITIVE_IONS.test(raw)) return { end: end + 1, nodes: [...nodes, sup(sign)] };
  return digits && atoms > 0 ? { end, nodes } : null;
}

// What follows a ^: (anything in brackets), a number or one letter.
function readPower(text: string, i: number): { end: number; nodes: ScienceNode[] } | null {
  if (text[i] === "(") {
    let depth = 0;
    for (let j = i; j < text.length; j++) {
      if (text[j] === "(") depth++;
      else if (text[j] === ")" && --depth === 0)
        return j === i + 1 ? null : { end: j + 1, nodes: formatScience(text.slice(i + 1, j)) };
    }
    return null;
  }
  const simple = /^[-−+]?(?:\d+(?:\.\d+)?|[A-Za-z](?![A-Za-z]))/.exec(text.slice(i))?.[0];
  return simple ? { end: i + simple.length, nodes: [simple.replace("-", "−")] } : null;
}

export function formatScience(text: string): ScienceNode[] {
  const out: ScienceNode[] = [];
  let plain = "";
  const push = (...nodes: ScienceNode[]) => {
    for (const node of nodes) {
      if (typeof node === "string") plain += node;
      else {
        if (plain) out.push(plain);
        plain = "";
        out.push(node);
      }
    }
  };

  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const before = text[i - 1];
    const rest = text.slice(i);
    let match: RegExpExecArray | null;

    if (c === "^") {
      const power = readPower(text, i + 1);
      if (power) {
        push({ as: "sup", nodes: power.nodes });
        i = power.end;
        continue;
      }
    }
    // T_A, r_g (one letter, then a short label)
    if (c === "_" && isLetter(before) && !isLetter(text[i - 2]) && (match = /^_([A-Za-z0-9]{1,3})(?![A-Za-z0-9_])/.exec(rest))) {
      push(sub(match[1]));
      i += match[0].length;
      continue;
    }
    // An ion in square brackets: [C4H9O]+
    if (c === "]" && /^\][+−](?![A-Za-z0-9√(])/.test(rest)) {
      push("]", sup(text[i + 1]));
      i += 2;
      continue;
    }
    if (!isWordChar(before) && before !== ".") {
      // Isotopes: 13C NMR, 35Cl. "1H" only for NMR, because "1H" can also mean one hydrogen.
      if ((match = /^(?:(13|14)(C)|(16|18)(O)|(35|37)(Cl)|(79|81)(Br))(?![A-Za-z0-9])|^(1)(H)(?=[ -]NMR)/.exec(rest))) {
        const [number, symbol] = match.slice(1).filter(Boolean);
        push(sup(number), symbol);
        i += match[0].length;
        continue;
      }
      // Standard electrode potential E0, and numbered variables: x0, t1
      if ((match = /^E0(?![A-Za-z0-9.])/.exec(rest))) {
        push("E", sup("0"));
        i += 2;
        continue;
      }
      if ((match = /^([a-z])(\d)(?![A-Za-z0-9.]\w|\w)/.exec(rest))) {
        push(match[1], sub(match[2]));
        i += 2;
        continue;
      }
      // Units copied without the ^: kJ g-1
      if (before === " " && (match = /^(g|kg|mol|L|K|cm)[-−]([1-3])(?![\w.]\w|\w)/.exec(rest))) {
        push(match[1], sup(`−${match[2]}`));
        i += match[0].length;
        continue;
      }
    }
    // Electrons: 2e−
    if (c === "e" && !isLetter(before) && /^e−(?![A-Za-z0-9√(])/.test(rest)) {
      push("e", sup("−"));
      i += 2;
      continue;
    }
    if ((c === "(" || /[A-Z]/.test(c)) && (c === "(" || !isLetter(before))) {
      const chemistry = readChemistry(text, i);
      if (chemistry) {
        push(...chemistry.nodes);
        i = chemistry.end;
        continue;
      }
    }
    push(c);
    i++;
  }
  if (plain) out.push(plain);
  return out;
}
