// The example note at the top of the landing page: what a parent in the Mentor
// tier would get. Made up, and it says so.
const DAYS = [
  { day: "Monday", studied: true },
  { day: "Tuesday", studied: true },
  { day: "Wednesday", studied: false },
  { day: "Thursday", studied: true },
  { day: "Friday", studied: true },
];

export function WeeklyNote({ className = "" }: { className?: string }) {
  return (
    <figure>
      <div className="ruled relative overflow-hidden border border-[#b9cbe6] bg-white shadow-[6px_6px_0_#dce7f6]">
        <div className="absolute inset-y-0 left-12 w-px bg-[#d9434f] sm:left-16" aria-hidden />
        {/* The week, marked in the margin the way a teacher would. */}
        <ul className="absolute top-[64px] left-0 w-12 text-[15px] leading-8 text-[#1d3c9e] sm:w-16" aria-label="Study days this week">
          {DAYS.map(({ day, studied }) => (
            <li key={day} className="relative h-8">
              <span className="sr-only">
                {day}: {studied ? "studied" : "no study"}
              </span>
              <span aria-hidden className={`absolute left-2 sm:left-4 ${studied ? "font-semibold" : "text-[#66738c]"}`}>
                {day[0]}
              </span>
              {studied && (
                <svg aria-hidden viewBox="0 0 12 12" className="absolute top-2.5 right-2 h-3 w-3 sm:right-3.5">
                  <path d="m2 6.5 3 3L10.5 2" fill="none" stroke="#d9434f" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </li>
          ))}
        </ul>
        <div className="pr-4 pb-8 pl-15 text-base leading-8 text-[#18233a] sm:pr-8 sm:pl-22">
          <p className={`${className} text-xl leading-8 font-semibold`}>Alex&apos;s week</p>
          <p className="text-[#5a6780]">Sunday 14 March</p>
          <p>Alex studied on four days, one more than last week.</p>
          <p>
            <mark className="bg-[#ffec80] text-inherit">Equilibrium has clicked.</mark> Chain rule questions haven&apos;t: the same ones
            keep coming back, so we worked through two together on Thursday.
          </p>
          <p>Next week: two short Methods sessions by Wednesday. I&apos;ll check in on Thursday.</p>
          <p>
            One to try at dinner: ask why a catalyst doesn&apos;t make more product. A good answer takes about a minute.
          </p>
        </div>
      </div>
      <figcaption className="mt-5 text-sm text-[#5a6780]">
        An example of the note a parent would get each week. Alex isn&apos;t a real student.
      </figcaption>
    </figure>
  );
}
