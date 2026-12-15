// A question's figure (diagram, graph, structure or table). The URL is a
// short-lived signed link to the private "figures" bucket.
export function QuestionFigure({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    // A plain <img>: signed links change every time, so Next's image optimiser
    // would only add work. The figure scrolls sideways on a phone if it's wide.
    <div className="my-3 overflow-x-auto rounded-lg border border-zinc-200 bg-white p-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="Figure for this question" className="mx-auto max-h-[28rem] max-w-full object-contain" />
    </div>
  );
}
