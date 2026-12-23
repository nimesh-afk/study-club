import { NextResponse } from "next/server";
import { deleteOldSignups } from "@/lib/marketing/service";

// Runs once a day by itself (vercel.json, about 2 am in Melbourne) and deletes waitlist sign-ups
// older than 12 months, as the privacy page says.
// It's safe without a password: it takes nothing from the request, says nothing about what it
// found, and only ever deletes what is already due. Keep it that way if you add to it.
export async function POST() {
  return new NextResponse(null, { status: (await deleteOldSignups()) ? 204 : 500 });
}
