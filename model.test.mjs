import test from "node:test";
import assert from "node:assert/strict";
import model from "./model.json" with { type: "json" };
import { predict } from "./predict.mjs";
test("blank and malformed inputs", () => {
  assert.deepEqual(predict(Array(64).fill(0), model), []);
  assert.throws(() => predict([4], model));
});
test("ten finite probabilities sum to one for each sample", () => {
  for (const input of model.samples) {
    const scores = predict(input, model);
    assert.equal(scores.length, 10);
    assert(Math.abs(scores.reduce((a, v) => a + v.p, 0) - 1) < 1e-10);
  }
});
test("confusion matrix agrees with the evaluation", () => {
  assert.equal(
    model.matrix.flat().reduce((a, b) => a + b),
    model.count,
  );
  assert.equal(
    model.matrix.reduce((s, r, i) => s + r[i], 0),
    model.correct,
  );
});
