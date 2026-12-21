/* A figure the wave counts up to. The engine finds it by data-n. */
export function Figure({ pre, value, unit }: { pre: string; value: string; unit: string }) {
  return (
    <span className="num">
      {pre ? <sup>{pre}</sup> : null}
      <span data-n={value}>{value}</span>
      <small>{unit}</small>
    </span>
  );
}
