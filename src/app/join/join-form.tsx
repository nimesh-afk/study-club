"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { LoginForm } from "@/app/login/login-form";
import { WAITLIST_SUBJECTS } from "@/lib/marketing/config";
import { join, type JoinState } from "./actions";

const start: JoinState = { email: "", message: "" };
const focus = "outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]";
const input = `min-h-12 w-full border border-[#8fa5cc] bg-white px-3 text-base ${focus}`;
const choice = "flex min-h-12 cursor-pointer items-center gap-2.5 border border-[#8fa5cc] bg-white px-3.5 has-checked:border-[#1d3c9e] has-checked:bg-[#eef3fc]";

export function JoinForm({ code, oneSubject, display }: { code: string | null; oneSubject: boolean; display: string }) {
  const [state, action, pending] = useActionState(join, start);
  const [sent, setSent] = useState<FormData | null>(null); // put back what they typed after a mistake
  const [wrongEmail, setWrongEmail] = useState<JoinState | null>(null); // they want to change what they typed
  const form = useRef<HTMLFormElement>(null);
  const codeSent = state.email !== "" && state !== wrongEmail;

  useEffect(() => {
    if (codeSent || !sent || !form.current) return;
    for (const el of Array.from(form.current.elements)) {
      if (!(el instanceof HTMLInputElement) || !el.name || el.type === "hidden") continue;
      if (el.type === "checkbox" || el.type === "radio") el.checked = sent.getAll(el.name).includes(el.value);
      else el.value = String(sent.get(el.name) ?? "");
    }
  }, [state, sent, codeSent]);

  if (codeSent)
    return (
      <div className="flex flex-col gap-4">
        <h2 className={`${display} text-2xl font-semibold`}>
          Check your email
        </h2>
        <p>Type the code we just sent you, and you&apos;re in. It can take a minute, and may land in spam. If this page closes, log in with the same email.</p>
        <LoginForm start={{ step: "code", email: state.email, message: "", isError: false }} onRestart={() => setWrongEmail(state)} />
      </div>
    );

  return (
    <form
      ref={form}
      action={action}
      onSubmit={(e: FormEvent<HTMLFormElement>) => setSent(new FormData(e.currentTarget))}
      noValidate
      className="flex flex-col gap-5"
    >
      <h2 className={`${display} text-2xl font-semibold`}>Join</h2>
      <input type="hidden" name="code" value={code ?? ""} />
      <p aria-hidden className="absolute -left-[9999px]">
        <label>
          Leave this empty <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </p>
      <label className="flex flex-col gap-1.5 font-medium">
        First name
        <input name="name" autoComplete="given-name" maxLength={60} className={input} />
      </label>
      <label className="flex flex-col gap-1.5 font-medium">
        Your email
        <input name="email" type="email" autoComplete="email" maxLength={200} className={input} />
        <span className="text-base font-normal text-[#5a6780]">Use one you can open. It&apos;s how you log in.</span>
      </label>
      <fieldset>
        <legend className="mb-1.5 font-medium">Your year level in 2027</legend>
        <div className="flex flex-wrap gap-2">
          {[10, 11, 12].map((y) => (
            <label key={y} className={choice}>
              <input type="radio" name="year" value={y} />
              Year {y}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 font-medium">{oneSubject ? "Your subject (Units 3 and 4)" : "Subjects you want (Units 3 and 4)"}</legend>
        <div className="flex flex-wrap gap-2">
          {WAITLIST_SUBJECTS.map((s) => (
            <label key={s.code} className={choice}>
              <input type={oneSubject ? "radio" : "checkbox"} name="subject" value={s.code} />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" name="agreed" className="mt-1 h-5 w-5 shrink-0" />
        <span>I&apos;m 16 or over, and you can use these details to set up my account.</span>
      </label>
      <p className="text-base">
        <Link href="/privacy" className={`underline underline-offset-4 ${focus}`}>
          What we keep and who sees it
        </Link>
      </p>
      {state.message && (
        <p role="alert" className="border-l-2 border-[#d9434f] bg-[#fdeff0] p-3">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={`min-h-13 self-start bg-[#1d3c9e] px-6 text-lg font-semibold text-white hover:bg-[#162f7d] disabled:opacity-60 ${focus}`}
      >
        {pending ? "Sending…" : "Email me a code"}
      </button>
    </form>
  );
}
