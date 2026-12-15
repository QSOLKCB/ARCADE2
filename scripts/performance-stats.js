// Nearest rank. Include cold starts, zero-duration reads and the slowest sample.
export function distribution(samples) {
  if (!samples.length || samples.some(t=>!Number.isFinite(t) || t<0)) throw Error("Invalid measurement");
  const sorted=samples.toSorted((a,b)=>a-b);
  const q=p=>sorted[Math.ceil(sorted.length*p)-1];
  return {n:samples.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)};
}
