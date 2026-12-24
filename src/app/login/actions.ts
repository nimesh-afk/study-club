"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { finishJoining } from "@/lib/invites/service";
import { createClient } from "@/lib/supabase/server";

export type LoginState = {
  step: "email" | "code";
  email: string;
  message: string;
  isError: boolean;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// One action handles all three buttons on the login page:
//   intent=send    -> email a one-time code
//   intent=verify  -> check the code and log in
//   intent=restart -> go back and use a different email
export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const intent = String(formData.get("intent") ?? "send");
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (intent === "restart") {
    return { step: "email", email: "", message: "", isError: false };
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return {
      step: "email",
      email,
      message: "Please enter a valid email address.",
      isError: true,
    };
  }

  const supabase = await createClient();

  if (intent === "verify") {
    const token = String(formData.get("code") ?? "").replace(/\s/g, "");
    if (!/^\d{6,10}$/.test(token)) {
      return {
        step: "code",
        email,
        message: "Enter the code from the email (numbers only).",
        isError: true,
      };
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    if (error) {
      return {
        step: "code",
        email,
        message: "That code didn't work or has expired. Check it, or ask for a new one.",
        isError: true,
      };
    }
    // Someone who was joining: their email is proved now, so their account is made. If it fails,
    // the page they land on tells them what to do.
    if (data.user?.email) await finishJoining(data.user.id, data.user.email);
    // Logged in. The home page sends each person to their own area.
    redirect("/");
  }

  // intent === "send"
  // shouldCreateUser: false -> this can never create an account.
  // Accounts are created only at /join or by an admin.
  // The login email shows a one-time code (Supabase email template).
  // emailRedirectTo is only used if a template ever includes a link again;
  // Supabase only accepts addresses on its allow-list.
  const origin = (await headers()).get("origin") ?? "";
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
    },
  });

  // Don't reveal whether an email has an account: only rate limits get
  // their own message; every other outcome looks the same.
  if (error?.status === 429) {
    return {
      step: "email",
      email,
      message: "Too many attempts. Please wait a few minutes and try again.",
      isError: true,
    };
  }

  return {
    step: "code",
    email,
    message:
      "If this email belongs to a Study Club member, a code is on its way. It can take a minute, and may land in spam the first time.",
    isError: false,
  };
}
