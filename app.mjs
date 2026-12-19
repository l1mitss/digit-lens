const $ = (id) => document.getElementById(id);

import { predict } from "./predict.mjs?v=af4d2bda";
const model = await (await fetch("./model.json?v=af4d2bda")).json();
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d", { willReadFrequently: true });
let drawing = false,
  fresh = true;
let current,
  erasing = false;
const past = [],
  future = [],
  gallery = [];
function snapshot() {
  return { image: ctx.getImageData(0, 0, 320, 320), fresh, inputs: current };
}
function restore(s) {
  ctx.putImageData(s.image, 0, 0);
  fresh = s.fresh;
  render(s.inputs);
}
function remember() {
  past.push(snapshot());
  if (past.length > 24) past.shift();
  future.length = 0;
}
$("undo").onclick = () => {
  if (past.length) {
    future.push(snapshot());
    restore(past.pop());
  }
};
$("redo").onclick = () => {
  if (future.length) {
    past.push(snapshot());
    restore(future.pop());
  }
};
for (const tool of ["pen", "eraser"])
  $(tool).onclick = () => {
    erasing = tool === "eraser";
    $("pen").setAttribute("aria-pressed", !erasing);
    $("eraser").setAttribute("aria-pressed", erasing);
  };
function render(inputs) {
  current = inputs;
  $("undo").disabled = !past.length;
  $("redo").disabled = !future.length;

  $("pixels").innerHTML = inputs
    .map(
      (x, i) =>
        `<button data-i="${i}" aria-label="Pixel ${i + 1}, ${x.toFixed(2)}" style="opacity:${0.12 + 0.88 * x}" title="${x.toFixed(2)}"></button>`,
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
  remember();
  paintGrid(model.samples[i]);
}
function paintGrid(data) {
  ctx.globalCompositeOperation = "source-over";
  fresh = true;
  ctx.clearRect(0, 0, 320, 320);

  data.forEach((v, j) => {
    ctx.fillStyle = "rgba(37,35,60," + v + ")";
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
  remember();
  ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";
  if (fresh && !erasing) ctx.clearRect(0, 0, 320, 320);
  fresh = false;
  ctx.lineWidth = +$("weight").value;
  ctx.strokeStyle = "#26243c";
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
  remember();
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
    if (v) c.style.background = "rgba(252,176,49," + (0.24 + v / 80) + ")";
    $("matrix").append(c);
  }
ctx.strokeStyle = "#26243c";
ctx.lineWidth = 33;
ctx.lineCap = "round";
ctx.lineJoin = "round";
ctx.stroke(
  new Path2D(
    "M 96 68 Q 170 17 228 54 Q 246 88 138 152 C 285 108 240 270 102 279",
  ),
);
readInk();
$("pixels").onclick = (e) => {
  const i = e.target.dataset.i;
  if (i === undefined) return;
  remember();
  const values = current.slice();
  values[i] = values[i] > 0.5 ? 0 : 1;
  paintGrid(values);
  fresh = false;
  $("pixels").children[i].focus({ preventScroll: true });
};
function sheet() {
  const c = document.createElement("canvas");
  c.width = c.height = 320;
  const brush = c.getContext("2d");
  brush.fillStyle = "white";
  brush.fillRect(0, 0, 320, 320);
  brush.drawImage(canvas, 0, 0);
  return c.toDataURL();
}
$("save").onclick = () => {
  const a = document.createElement("a");
  a.href = sheet();
  a.download = "digit.png";
  a.click();
};
function renderGallery() {
  $("gallery").replaceChildren();
  if (!gallery.length)
    $("gallery").textContent =
      "Keep up to eight sketches here to compare their predictions during this session.";
  for (const item of gallery) {
    const b = document.createElement("button"),
      img = new Image();
    img.src = item.url;
    img.alt = "Restore sketch";
    b.append(img, item.caption);
    b.onclick = () => {
      remember();
      restore(item.data);
    };
    $("gallery").append(b);
  }
}
$("pin").onclick = () => {
  if (!current.some(Boolean)) return;
  gallery.unshift({
    url: sheet(),
    data: snapshot(),
    caption: $("prediction").textContent + " · " + $("score").textContent,
  });
  gallery.length = Math.min(8, gallery.length);
  renderGallery();
};
$("empty").onclick = () => {
  gallery.length = 0;
  renderGallery();
};
renderGallery();
