type StatProps = { pre?: string; value: string; unit: string; label: string; source: string; delay?: number };

export function Stat({ pre, value, unit, label, source, delay = 0 }: StatProps) {
  return (
    <article className="stat card lift rv" style={{ "--d": `${delay}s` } as React.CSSProperties}>
      <span className="v">
        {pre ? <small className="pre">{pre}</small> : null}
        {value}
        <small>{unit}</small>
      </span>
      <span className="l">{label}</span>
      <span className="label">{source}</span>
    </article>
  );
}
