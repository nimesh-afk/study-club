// Rules for inviting friends. Pure functions (tests beside it).
import { canAgreeForSelf } from "../consent.ts";
import { WAITLIST_SUBJECTS } from "../marketing/config.ts";

export const MAX_WAITING_PER_STUDENT = 10; // one leaked link can't flood the list
export const MAX_REQUESTS_PER_DAY = 50; // for everyone together
export const REQUEST_DAYS = 30; // then an unanswered request is deleted

// Letters and numbers that can't be mixed up (no 0, 1, i, l or o).
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export function codeFrom(bytes: Uint8Array): string {
  return Array.from(bytes.slice(0, 12), (b) => ALPHABET[b % ALPHABET.length]).join("");
}
export const isCode = (code: string) => /^[a-z2-9]{12}$/.test(code);

export type JoinRequest = { email: string; display_name: string; year_level: number; subjects: string[] };
export type JoinCheck = { ok: true; request: JoinRequest } | { ok: false; message: string };

const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/;

export function checkJoinRequest(input: { name: string; email: string; year: string; subjects: string[]; agreed: boolean }): JoinCheck {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 60) return { ok: false, message: "Enter your first name." };
  const email = input.email.trim().toLowerCase();
  if (email.length > 200 || !EMAIL.test(email)) return { ok: false, message: "Enter your email address, like name@example.com." };
  const year = Number(input.year);
  if (!Number.isInteger(year) || year > 12 || !canAgreeForSelf(year)) return { ok: false, message: "Choose your year level in 2027." };
  const subjects = WAITLIST_SUBJECTS.map((s) => s.code as string).filter((code) => input.subjects.includes(code));
  if (subjects.length === 0) return { ok: false, message: "Choose at least one subject." };
  if (!input.agreed)
    return { ok: false, message: "Tick the box if you're 16 or over. If you're younger, ask a parent or carer to talk to the person who runs Study Club." };
  return { ok: true, request: { email, display_name: name, year_level: year, subjects } };
}
