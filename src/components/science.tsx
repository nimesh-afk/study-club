// Shows question text with proper subscripts and superscripts (H₂O, Cu²⁺, e⁻ˣ).
// Display only: the stored text stays plain (rules in src/lib/science/format.ts).
import { Fragment, type ReactNode } from "react";
import { formatScience, type ScienceNode } from "@/lib/science/format";

function render(nodes: ScienceNode[]): ReactNode {
  return nodes.map((node, i) => {
    if (typeof node === "string") return <Fragment key={i}>{node}</Fragment>;
    return node.as === "sub" ? <sub key={i}>{render(node.nodes)}</sub> : <sup key={i}>{render(node.nodes)}</sup>;
  });
}

export function Science({ text }: { text: string }) {
  return <>{render(formatScience(text))}</>;
}
