import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PUBLIC_PAGES_OPEN } from "@/lib/marketing/config";
import { LeaveForm } from "./leave-form";

export const metadata: Metadata = { title: "Leave the waitlist · Study Club", robots: { index: false } };

export default function LeaveWaitlistPage() {
  if (!PUBLIC_PAGES_OPEN) notFound();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-16">
      <div>
        <Link href="/" className="text-sm text-zinc-600 underline">
          Study Club
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Leave the mentor waitlist</h1>
        <p className="mt-1 text-zinc-600">We&apos;ll delete your email and your answers straight away.</p>
      </div>
      <LeaveForm />
    </main>
  );
}
