type StatProps = { pre?: string; value: string; unit: string; label: string; source: string };

export function Stat({ pre, value, unit, label, source }: StatProps) {
  return (
    <article className="stat card lift" data-dust="card">
      <span className="v">
        {pre ? <small className="pre">{pre}</small> : null}
        <span data-count={value}>{value}</span>
        <small>{unit}</small>
      </span>
      <span className="l">{label}</span>
      <span className="label">{source}</span>
    </article>
  );
}
