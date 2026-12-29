export default function Marquee({ items }: { items: string[] }) {
  const row = (
    <ul className="flex shrink-0 items-center" aria-hidden>
      {items.map((t, i) => (
        <li key={i} className="display whitespace-nowrap px-8 text-3xl md:text-5xl">
          {t}
          <span className="ml-16 inline-block h-3 w-3 bg-shu align-middle" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden bg-sumi py-6 text-washi" role="region" aria-label={"Failure modes: " + items.join(", ")}>
      <div className="marquee-track">
        {row}
        {row}
      </div>
    </div>
  );
}
