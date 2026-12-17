// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatScience, type ScienceNode } from "./format.ts";

// Shows subscripts as {…} and superscripts as <…>.
const show = (nodes: ScienceNode[]): string =>
  nodes.map((n) => (typeof n === "string" ? n : n.as === "sub" ? `{${show(n.nodes)}}` : `<${show(n.nodes)}>`)).join("");
const cases = (list: [string, string][]) => {
  for (const [from, to] of list) assert.equal(show(formatScience(from)), to, from);
};

test("formulas", () =>
  cases([
    ["6CO2(g) + 6H2O(l) → C6H12O6(aq)+ 6O2(g)", "6CO{2}(g) + 6H{2}O(l) → C{6}H{12}O{6}(aq)+ 6O{2}(g)"],
    ["CH3(CH2)4CH=CHCH2CH=CH(CH2)7COOH.", "CH{3}(CH{2}){4}CH=CHCH{2}CH=CH(CH{2}){7}COOH."],
    ["(CH3(CH2)16COOH)", "(CH{3}(CH{2}){16}COOH)"],
    ["(CH3)2CHOH", "(CH{3}){2}CHOH"],
    ["n(C2H2O4) = 2Ni(OH)2", "n(C{2}H{2}O{4}) = 2Ni(OH){2}"],
    ["25½O2, RCH2Cl, R–CH3, LiCoO2, Cr2(SO4)3", "25½O{2}, RCH{2}Cl, R–CH{3}, LiCoO{2}, Cr{2}(SO{4}){3}"],
    ["[CH3OH]/([CO][H2]^2)", "[CH{3}OH]/([CO][H{2}]<2>)"],
    ["H2-producing, Cl2(g)/UV, H2O(g)/H3PO4", "H{2}-producing, Cl{2}(g)/UV, H{2}O(g)/H{3}PO{4}"],
  ]));

test("charges", () =>
  cases([
    ["Cu2+, Fe2+/Fe3+, 2Cr3+(aq), Al3+", "Cu<2+>, Fe<2+>/Fe<3+>, 2Cr<3+>(aq), Al<3+>"],
    ["MnO4−(aq), I−/I2, OH−, H+(aq)", "MnO{4}<−>(aq), I<−>/I{2}, OH<−>, H<+>(aq)"],
    ["Cr2O7^2−(aq) + 14H+ + 6e−", "Cr{2}O{7}<2−>(aq) + 14H<+> + 6e<−>"],
    ["n(C2O4^2−) = 1", "n(C{2}O{4}<2−>) = 1"],
    ["FeSCN2+(aq), NH4+, −NH3+", "FeSCN<2+>(aq), NH{4}<+>, −NH{3}<+>"],
    ["[C4H9(35Cl)O]+, [(CH3)2CCH2OH]+", "[C{4}H{9}(<35>Cl)O]<+>, [(CH{3}){2}CCH{2}OH]<+>"],
    ["2H2+ O2, CO2+ H2O", "2H{2}+ O{2}, CO{2}+ H{2}O"],
  ]));

test("isotopes, units and powers", () =>
  cases([
    ["13C NMR, 1H NMR, 13C-NMR, 35Cl and 37Cl", "<13>C NMR, <1>H NMR, <13>C-NMR, <35>Cl and <37>Cl"],
    ["2840 kJ mol^-1. 4.18 J g^-1 °C^-1", "2840 kJ mol<−1>. 4.18 J g<−1> °C<−1>"],
    ["2.5 x 10^-3 m^3, kJ g-1:", "2.5 x 10<−3> m<3>, kJ g<−1>:"],
    ["p(NH3)^2/(p(N2) p(H2)^3)", "p(NH{3})<2>/(p(N{2}) p(H{2})<3>)"],
    ["E0 = 1.23 V", "E<0> = 1.23 V"],
  ]));

test("maths", () =>
  cases([
    ["3πe^(3x) + e^(−x)", "3πe<3x> + e<−x>"],
    ["e^(3logₑ(x)), e^(2(x + 1))", "e<3logₑ(x)>, e<2(x + 1)>"],
    ["(0.25)^x(0.75)^(10 − x)", "(0.25)<x>(0.75)<10 − x>"],
    ["(2/3)k^(3/2)", "(2/3)k<3/2>"],
    ["Pr(T_A < 3), r_g ⊆ d_f, x0 and x1:", "Pr(T{A} < 3), r{g} ⊆ d{f}, x{0} and x{1}:"],
  ]));

test("ordinary text is left alone", () => {
  for (const text of [
    "C2 and C3 of the chain, up to C8, product P1 and P2's yield",
    "Section B Q5a(ii), HPLC, IUPAC, CHEM34, SDG 13, UV, 1H in total, 6C",
    "f(x) = 2(x − 1), (e − 1), n+1 rule, N(0, 1), X ~ Bi(10, 0.25)",
    "Fill in: ____ and a_long_name, x^ and y^(, 50 mL, In 2024, Be careful",
    "x√(x + 1), √3/2, f′(x), d/dx",
    "",
  ])
    assert.equal(show(formatScience(text)), text);
});
