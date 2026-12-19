import { NextResponse, type NextRequest } from "next/server";
import { EVENTS, HEADLINE_TEST, NO_VARIANT, PUBLIC_PAGES_OPEN, SOURCES, STUDENT_PAGE } from "@/lib/marketing/config";
import { GUIDES } from "@/lib/marketing/guides";
import { countEvent } from "@/lib/marketing/service";

// Adds one to today's totals for a public page. Only known values get in, and
// nothing about the visitor is kept (docs/MARKETING.md).
const PAGES = ["/", STUDENT_PAGE, ...GUIDES.map((g) => `/guides/${g.slug}`)];

export async function POST(request: NextRequest) {
  if (!PUBLIC_PAGES_OPEN) return new NextResponse(null, { status: 404 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const page = PAGES.find((p) => p === body?.page);
  const variant = [NO_VARIANT, ...HEADLINE_TEST.variants.map((v) => v.id)].find((v) => v === body?.variant);
  const source = SOURCES.find((s) => s === body?.source);
  const event = EVENTS.find((e) => e === body?.event);
  if (!page || !variant || !source || !event) return new NextResponse(null, { status: 400 });
  await countEvent(page, variant, source, event);
  return new NextResponse(null, { status: 204 });
}
