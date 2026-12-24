// Header and footer for the public guides, in the landing page's colours.
import Link from "next/link";
import type { ReactNode } from "react";

export const link = "underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]";

export function PublicPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-white text-[17px] leading-relaxed text-[#18233a]">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-4">
        <Link href="/" className="flex min-h-11 items-center text-xl font-semibold">
          Study Club
        </Link>
        <Link href="/guides" className={`flex min-h-11 items-center ${link}`}>
          Guides for parents
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-6 pb-16">{children}</main>
      <footer className="border-t border-[#b9cbe6]">
        <div className="mx-auto w-full max-w-3xl px-5 py-8 text-sm text-[#5a6780]">
          <Link href="/help" className={`mr-6 inline-flex min-h-11 items-center ${link}`}>
            Help
          </Link>
          <Link href="/privacy" className={`inline-flex min-h-11 items-center ${link}`}>
            Privacy and safety
          </Link>
          <Link href="/refunds" className={`ml-6 inline-flex min-h-11 items-center ${link}`}>
            Refunds and contact
          </Link>
          <Link href="/terms" className={`ml-6 inline-flex min-h-11 items-center ${link}`}>
            Terms
          </Link>
          <p className="mt-2">
            VCE® is a registered trade mark of the Victorian Curriculum and Assessment Authority (VCAA). Study Club is independent. It
            isn&apos;t connected with or endorsed by the VCAA.
          </p>
        </div>
      </footer>
    </div>
  );
}
