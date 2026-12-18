// Names the thing someone pointed at, for feedback. Browser only.
// It uses the names of buttons, links and headings. It never reads what a person
// typed, a paragraph, or which answer was chosen: those can hold a student's work.

const HEADINGS = "h1, h2, h3, legend";

// The first piece of text inside, so a link's scores and details are left out.
function firstText(el: Element): string {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode())
    // The whole piece it's in: React splits "Question 1 of 6" into several text nodes.
    if (node.textContent?.trim()) return (node.parentElement?.textContent ?? "").replace(/\s+/g, " ").trim();
  return "";
}

function ownName(el: Element): string {
  if (el.closest("textarea, input:not([type=radio])")) return "Answer box";
  if (el.closest("label")) return el.closest("label")?.querySelector("textarea, input:not([type=radio])") ? "Answer box" : "Answer choice";
  if (el.closest("img, figure")) return "Figure";
  const named = el.closest(`button, a, summary, select, ${HEADINGS}`);
  if (!named) return "";
  if (named.matches("select")) return named.getAttribute("aria-label") ?? "Menu";
  return named.getAttribute("aria-label") ?? firstText(named);
}

// The heading of the part of the page it's in.
function headingAbove(el: Element, not: string): string {
  for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
    if (!box.matches("section, fieldset, details, article, main")) continue;
    const heading = box.querySelector(HEADINGS);
    const text = heading ? firstText(heading) : "";
    if (text && text !== not) return text;
  }
  return "";
}

export function spotLabel(el: Element): string {
  const name = ownName(el);
  const heading = headingAbove(el, name);
  if (name && heading) return `${name}, in “${heading}”`;
  return name || heading || "This page";
}
