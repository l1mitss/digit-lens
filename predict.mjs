export function predict(pixels, { weights, bias }) {
  if (
    pixels.length !== 64 ||
    pixels.some((v) => !Number.isFinite(v) || v < 0 || v > 1)
  )
    throw new RangeError("Expected 64 intensities between zero and one");
  if (!pixels.some(Boolean)) return [];
  const logits = weights.map((row, i) =>
    row.reduce((s, w, j) => s + w * pixels[j], bias[i]),
  );
  const max = Math.max(...logits),
    exps = logits.map((v) => Math.exp(v - max)),
    total = exps.reduce((a, b) => a + b);
  return exps
    .map((v, digit) => ({ digit, p: v / total }))
    .sort((a, b) => b.p - a.p);
}
