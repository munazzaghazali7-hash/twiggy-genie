export function CountUp({ value }: { value: number }) {
  return <span className="t-short-copy" data-total-counter>₹{value}</span>;
}
