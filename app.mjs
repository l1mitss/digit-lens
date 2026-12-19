const $ = (id) => document.getElementById(id);

import { predict } from "./predict.mjs";
const model = await (await fetch("./model.json")).json();
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d", { willReadFrequently: true });
let drawing = false,
  fresh = true;
function render(inputs) {
  $("pixels").innerHTML = inputs
    .map(
      (x) =>
        `<i style="opacity:${0.07 + 0.93 * x}" title="${x.toFixed(2)}"></i>`,
    )
    .join("");
  const scores = predict(inputs, model);
  const fmt = (p) => (100 * p).toFixed(1) + "%";
  $("prediction").textContent = scores[0]?.digit ?? "–";
  $("score").textContent = scores.length ? fmt(scores[0].p) : "Draw a digit";
  $("bars").innerHTML = scores
    .map(
      ({ digit, p }) =>
        `<div class="bar">${digit}<span><i style="width:${fmt(p)}"></i></span><b>${fmt(p)}</b></div>`,
    )
    .join("");
}
function sample(i) {
  fresh = true;
  ctx.clearRect(0, 0, 320, 320);
  const data = model.samples[i];
  data.forEach((v, j) => {
    ctx.fillStyle = "rgba(240,247,243," + v + ")";
    ctx.fillRect((j % 8) * 40, Math.floor(j / 8) * 40, 40, 40);
  });
  render(data);
}
function readInk() {
  const pixels = ctx.getImageData(0, 0, 320, 320).data;
  let l = 320,
    t = 320,
    r = 0,
    b = 0;
  for (let i = 3; i < pixels.length; i += 4)
    if (pixels[i]) {
      const x = (i >> 2) % 320,
        y = i >> 2;
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, Math.floor(y / 320));
      b = Math.max(b, Math.floor(y / 320));
    }
  if (l > r) return render(Array(64).fill(0));
  const scale = Math.min(6 / (r - l + 1), 8 / (b - t + 1)),
    w = (r - l + 1) * scale,
    h = (b - t + 1) * scale;
  const tiny = document.createElement("canvas");
  tiny.width = tiny.height = 8;
  const c = tiny.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(
    canvas,
    l,
    t,
    r - l + 1,
    b - t + 1,
    (8 - w) / 2,
    (8 - h) / 2,
    w,
    h,
  );
  render(
    [...c.getImageData(0, 0, 8, 8).data]
      .filter((_, i) => i % 4 === 3)
      .map((v) => v / 255),
  );
}
function point(e) {
  const a = canvas.getBoundingClientRect();
  return [
    ((e.clientX - a.left) * 320) / a.width,
    ((e.clientY - a.top) * 320) / a.height,
  ];
}
canvas.onpointerdown = (e) => {
  if (drawing) return;
  canvas.setPointerCapture(e.pointerId);
  drawing = true;
  if (fresh) ctx.clearRect(0, 0, 320, 320);
  fresh = false;
  ctx.lineWidth = 32;
  ctx.strokeStyle = "#f4f7f3";
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(...point(e));
  canvas.onpointermove(e);
};
canvas.onpointermove = (e) => {
  if (!drawing || !canvas.hasPointerCapture(e.pointerId)) return;
  ctx.lineTo(...point(e));
  ctx.stroke();
  readInk();
};
canvas.onlostpointercapture = () => (drawing = false);
$("clear").onclick = () => {
  fresh = true;
  ctx.clearRect(0, 0, 320, 320);
  readInk();
};
for (let i = 0; i < 10; i++) {
  let btn = document.createElement("button");
  btn.textContent = i;
  btn.onclick = () => sample(i);
  $("samples").append(btn);
}
$("report").onclick = () => $("reportDialog").showModal();
const dialog = document.querySelector("dialog");
dialog.id = "reportDialog";
$("close").onclick = () => dialog.close();
$("stats").textContent =
  `${model.correct} of ${model.count} held-out images correct (${((100 * model.correct) / model.count).toFixed(1)}%). Logistic regression trained on ${model.train} examples.`;
for (let i = -1; i < 10; i++)
  for (let j = -1; j < 10; j++) {
    const c = document.createElement("span"),
      v = model.matrix[i]?.[j];
    c.textContent = v ?? (i === -1 && j === -1 ? "" : Math.max(i, j));
    if (v) c.style.background = "rgba(155,204,86," + (0.24 + v / 80) + ")";
    $("matrix").append(c);
  }
ctx.strokeStyle = "#f4f7f3";
ctx.lineWidth = 33;
ctx.lineCap = "round";
ctx.lineJoin = "round";
ctx.stroke(
  new Path2D(
    "M 96 68 Q 170 17 228 54 Q 246 88 138 152 C 285 108 240 270 102 279",
  ),
);
readInk();
