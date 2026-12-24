"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ANSWERS, GROUPS, findAnswers, type Answer } from "@/lib/help/answers";

// Search and answers. The search stays in the browser: nothing typed here is sent or saved.
export function HelpSearch({ onSale }: { onSale: boolean }) {
  const [query, setQuery] = useState("");
  const found = findAnswers(query);
  const searching = query.trim() !== "";

  // A link to one answer (/help#refund) opens it.
  useEffect(() => {
    const open = () => {
      const el = document.getElementById(window.location.hash.slice(1));
      if (el instanceof HTMLDetailsElement) {
        el.open = true;
        el.scrollIntoView({ block: "start" });
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  return (
    <>
      <label htmlFor="help-search" className="mt-6 block font-medium">
        What do you need help with?
      </label>
      <input
        id="help-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Try “code” or “refund”"
        autoComplete="off"
        className="mt-2 w-full rounded-lg border border-zinc-300 px-4 py-3 text-base outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
      />
      <p role="status" className="mt-2 text-sm text-zinc-600">
        {searching && (found.length === 0 ? "No answers match. Try another word, or email us below." : `${found.length} ${found.length === 1 ? "answer" : "answers"}`)}
      </p>
      {searching ? (
        <Answers items={found} onSale={onSale} />
      ) : (
        GROUPS.map((group) => (
          <section key={group} className="mt-6">
            <h2 className="mb-2 text-lg font-semibold">{group}</h2>
            <Answers items={ANSWERS.filter((a) => a.group === group)} onSale={onSale} />
          </section>
        ))
      )}
    </>
  );
}

function Answers({ items, onSale }: { items: Answer[]; onSale: boolean }) {
  return (
    <div className="divide-y divide-zinc-200 border-y border-zinc-200 empty:hidden">
      {items.map((a) => (
        <details key={a.id} id={a.id} className="scroll-mt-4">
          <summary className="cursor-pointer py-3 font-medium">{a.question}</summary>
          <div className="flex flex-col gap-2 pb-4 leading-relaxed text-zinc-700">
            {a.id === "premium" && !onSale && <p>Premium isn&apos;t on sale yet.</p>}
            {a.answer.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {a.link && (
              <Link href={a.link.href} className="underline">
                {a.link.label}
              </Link>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
