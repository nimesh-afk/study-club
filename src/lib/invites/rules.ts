// Rules for joining, with or without a friend's invite link. Pure functions (tests beside it).
// Anyone of 16 or over can join by themselves (Nimesh, 24 December 2026). Under 16, a parent or
// carer agrees first, and an admin adds the student on the People page.
import { canAgreeForSelf } from "../consent.ts";
import { MAX_SUBJECTS, WAITLIST_SUBJECTS } from "../marketing/config.ts";
import { TIER_RULES, type Tier } from "../tiers.ts";
import { INVITE_REWARDS } from "./rewards.ts";

// The switch. While it's false, nobody new can join by themselves; an admin can still add people.
export const JOINING_OPEN: boolean = true;

// For everyone together, so a robot can't use up the emails that members need to log in.
export const MAX_JOINS_PER_HOUR = 15;
export const MAX_JOINS_PER_DAY = 50;
export const UNFINISHED_DAYS = 7; // then what someone who never typed their code gave us is deleted

// What a new account starts with: Premium for a month from a friend's link, otherwise Free.
export function tierOnJoining(invited: boolean): Tier {
  return invited && INVITE_REWARDS ? "premium" : "free";
}
export const subjectsOnJoining = (invited: boolean) => TIER_RULES[tierOnJoining(invited)].subjects;

// Letters and numbers that can't be mixed up (no 0, 1, i, l or o).
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export function codeFrom(bytes: Uint8Array): string {
  return Array.from(bytes.slice(0, 12), (b) => ALPHABET[b % ALPHABET.length]).join("");
}
export const isCode = (code: string) => /^[a-z2-9]{12}$/.test(code);

export type JoinRequest = { email: string; display_name: string; year_level: number; subjects: string[] };
export type JoinCheck = { ok: true; request: JoinRequest } | { ok: false; message: string };

const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/;

export function checkJoinRequest(
  input: { name: string; email: string; year: string; subjects: string[]; agreed: boolean },
  maxSubjects: number,
): JoinCheck {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 60) return { ok: false, message: "Enter your first name." };
  const email = input.email.trim().toLowerCase();
  if (email.length > 200 || !EMAIL.test(email)) return { ok: false, message: "Enter your email address, like name@example.com." };
  const year = Number(input.year);
  if (!Number.isInteger(year) || year > 12 || !canAgreeForSelf(year)) return { ok: false, message: "Choose your year level in 2027." };
  const subjects = WAITLIST_SUBJECTS.map((s) => s.code as string).filter((code) => input.subjects.includes(code));
  if (subjects.length === 0) return { ok: false, message: maxSubjects === 1 ? "Choose a subject." : "Choose at least one subject." };
  if (subjects.length > maxSubjects) return { ok: false, message: "Choose one subject to start with." };
  if (subjects.length > MAX_SUBJECTS) return { ok: false, message: `Choose up to ${MAX_SUBJECTS} subjects.` };
  if (!input.agreed)
    return { ok: false, message: "Tick the box if you're 16 or over. If you're younger, ask a parent or carer to email us." };
  return { ok: true, request: { email, display_name: name, year_level: year, subjects } };
}
