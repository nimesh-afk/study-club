import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPage, link } from "@/components/landing/public-page";
import { VisitCounter } from "@/components/landing/visit-counter";
import { NO_VARIANT, PUBLIC_PAGES_OPEN, SITE_URL } from "@/lib/marketing/config";
import { GUIDES } from "@/lib/marketing/guides";

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide || !PUBLIC_PAGES_OPEN) return {};
  const { title, description } = guide;
  const url = `/guides/${slug}`;
  return {
    metadataBase: new URL(SITE_URL),
    title: `${title} · Study Club`,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Study Club", locale: "en_AU", type: "article" },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide || !PUBLIC_PAGES_OPEN) notFound();
  return (
    <PublicPage>
      <VisitCounter page={`/guides/${slug}`} variant={NO_VARIANT} />
      <article>
        <h1 className="text-4xl leading-tight font-semibold text-balance">{guide.title}</h1>
        <p className="mt-3 text-base text-[#5a6780]">
          Updated{" "}
          {new Date(`${guide.updated}T00:00:00Z`).toLocaleDateString("en-AU", { dateStyle: "long", timeZone: "UTC" })}. Written with the
          help of AI and checked against the sources below.
        </p>
        <div className="mt-8 flex flex-col gap-4 text-lg leading-relaxed">
          {guide.body.map((block, i) =>
            "h" in block ? (
              <h2 key={i} className="mt-5 text-2xl leading-snug font-semibold">
                {block.h}
              </h2>
            ) : "list" in block ? (
              <ul key={i} className="flex list-disc flex-col gap-2 pl-6">
                {block.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p key={i}>{block.p}</p>
            ),
          )}
        </div>
        {guide.sources.length > 0 && (
          <section className="mt-10 text-base">
            <h2 className="font-semibold">Sources</h2>
            <ul className="mt-2 flex list-disc flex-col gap-2 pl-6">
              {guide.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} className={link}>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
      <aside className="mt-12 border-l-2 border-[#d9434f] bg-[#f4f8fd] p-6">
        <p className="text-xl font-semibold">Want someone else asking these questions too?</p>
        <p className="mt-2">
          We&apos;re planning a Mentor tier: a real person who checks in on your child&apos;s study each week and tells you how it&apos;s
          going. It isn&apos;t open yet, and it&apos;s free to join the waitlist.
        </p>
        <Link
          href="/#waitlist"
          className="mt-4 inline-flex min-h-12 items-center bg-[#1d3c9e] px-5 font-semibold text-white outline-offset-2 hover:bg-[#162f7d] focus-visible:outline-2 focus-visible:outline-[#1d3c9e]"
        >
          See the mentor waitlist
        </Link>
      </aside>
    </PublicPage>
  );
}
