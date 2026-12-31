// Use the supplied alpha channel, or remove a plain backdrop connected to the border.
function cutBackdrop(rgb, w, h) {
  const total = w * h,
    queue = new Int32Array(total),
    seen = new Uint8Array(total);
  const corners = [0, w - 1, total - w, total - 1];
  const close = (i, j) =>
    [0, 1, 2].every((k) => Math.abs(rgb[4 * i + k] - rgb[4 * j + k]) < 12);
  const seed = corners.find(
    (i) => corners.filter((j) => close(i, j)).length >= 3,
  );
  if (seed === undefined || corners.some((i) => rgb[4 * i + 3] < 250)) return;
  let end = 0;
  function visit(i) {
    if (!seen[i] && close(i, seed)) {
      seen[i] = 1;
      queue[end++] = i;
    }
  }
  for (let x = 0; x < w; x++) {
    visit(x);
    visit(total - w + x);
  }
  for (let i = 0; i < total; i += w) {
    visit(i);
    visit(i + w - 1);
  }
  for (let j = 0; j < end; j++) {
    const i = queue[j];
    if (i % w) visit(i - 1);
    if (i % w < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < total - w) visit(i + w);
  }
  if (end < total * 0.1 || end > total * 0.97) return;
  for (let i = 0; i < end; i++) rgb[4 * queue[i] + 3] = 0;
}

// Align two silhouettes by height, then by the visible span of each scanline.
function alignRear(front, rear, w, h) {
  function spans(rgb) {
    const rows = [];
    for (let y = 0; y < h; y++) {
      let left = 0,
        right = w - 1;
      while (left < w && rgb[(y * w + left) * 4 + 3] <= 12) left++;
      while (right >= left && rgb[(y * w + right) * 4 + 3] <= 12) right--;
      if (left <= right) rows.push({ y, left, right });
    }
    return rows;
  }
  const a = spans(front),
    b = spans(rear);
  if (!b.length) throw Error("Ảnh mặt sau trống");
  const mapped = new Uint8ClampedArray(front.length);
  a.forEach(({ y, left, right }, i) => {
    const r = b[Math.round((i * (b.length - 1)) / Math.max(1, a.length - 1))];
    for (let x = left; x <= right; x++) {
      const u = (right - x) / Math.max(1, right - left);
      const j = 4 * (r.y * w + Math.round(r.left + u * (r.right - r.left)));
      mapped.set(rear.subarray(j, j + 4), 4 * (y * w + x));
    }
  });
  return mapped;
}

// Approximate local thickness from the distance to the silhouette.
// The two shells meet within one splat radius at the contour.
function thickness(rgb, w, h) {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) {
    if (rgb[4 * i + 3] <= 12) continue;
    const x = i % w;
    d[i] = 1 + Math.min(x ? d[i - 1] : 0, i >= w ? d[i - w] : 0);
  }
  for (let i = d.length - 1; i >= 0; i--) {
    const x = i % w;
    d[i] = Math.min(
      d[i],
      1 + (x < w - 1 ? d[i + 1] : 0),
      1 + (i + w < d.length ? d[i + w] : 0),
    );
  }
  return d;
}

function encodeOrbit(pixels, back, w, h) {
  const field = thickness(pixels, w, h);
  let count = 0;
  for (const d of field) if (d) count += 2;
  if (!count) throw Error("Ảnh trống");
  const bytes = new Uint8Array(16 + count * 20);
  const view = new DataView(bytes.buffer);
  bytes.set([78, 71, 83, 80, 3]);
  view.setUint32(8, count, true);
  bytes[13] = 16;
  const alpha = 16 + count * 9,
    color = alpha + count;
  const scale = color + count * 3,
    rotation = scale + count * 3;
  const size = Math.max(w, h);
  const radius = Math.round((Math.log(0.83 / size) + 10) * 16);
  function fixed24(offset, value) {
    const v = Math.round(value * 65536);
    bytes[offset] = v;
    bytes[offset + 1] = v >> 8;
    bytes[offset + 2] = v >> 16;
  }
  let n = 0;
  const cap = Math.max(1, Math.min(w * 0.27, h * 0.17));
  for (let i = 0; i < field.length; i++) {
    if (!field[i]) continue;
    const x = i % w,
      y = Math.floor(i / w);
    const z = cap * Math.tanh((field[i] - 0.5) / cap);
    const shade = 0.77 + 0.23 * (z / cap);
    for (const side of [1, -1]) {
      const src = side === 1 ? pixels : back;
      const j = 4 * i;
      fixed24(16 + 9 * n, (x + 0.5 - w / 2) / size);
      fixed24(19 + 9 * n, (h / 2 - y - 0.5) / size);
      fixed24(22 + 9 * n, (side * z) / size);
      bytes[alpha + n] = pixels[4 * i + 3];
      for (let k = 0; k < 3; k++) {
        const value = src[j + 3] > 12 ? src[j + k] : pixels[4 * i + k];
        bytes[color + n * 3 + k] = Math.round(
          127.5 + ((value * shade - 127.5) * 0.15) / 0.28209479,
        );
        bytes[scale + n * 3 + k] = radius;
      }
      bytes[rotation + n * 4 + 3] = 192;
      n++;
    }
  }
  return bytes;
}

async function makePhoto(file, rear) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const ratio = 480 / Math.max(image.width, image.height);
  const w = (canvas.width = Math.max(1, Math.round(image.width * ratio)));
  const h = (canvas.height = Math.max(1, Math.round(image.height * ratio)));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  image.close();
  const front = ctx.getImageData(0, 0, w, h);
  cutBackdrop(front.data, w, h);
  ctx.putImageData(front, 0, 0);
  const posterUrl = canvas.toDataURL("image/webp", 0.9);
  if (rear) {
    const second = await createImageBitmap(rear);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(second, 0, 0, w, h);
    second.close();
  } else {
    // Use softened colors only. Hidden details cannot be inferred from one view.
    ctx.filter = "blur(12px)";
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(canvas, 0, 0);
  }
  let back = ctx.getImageData(0, 0, w, h).data;
  if (rear) {
    cutBackdrop(back, w, h);
    back = alignRear(front.data, back, w, h);
  }
  const data = encodeOrbit(front.data, back, w, h);
  const stream = new Blob([data])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const modelUrl = URL.createObjectURL(await new Response(stream).blob());
  const distance = (4.8 * Math.max(w, h, (w * innerHeight) / innerWidth)) / 480;
  const pose = (id, labelZh, yaw, d) => ({
    id,
    labelZh,
    yaw,
    pitch: 0,
    distance: d,
    target: [0, 0, 0],
    fov: 26,
  });
  const full = pose("full", "Mặc định", 0, distance);
  return {
    id: "anh-rieng",
    photo: true,
    hasRear: !!rear,
    mode: "orbit-360",
    number: "12",
    title: "Ảnh của bạn",
    titleEn: "Mô hình 360°",
    subtitle: "Kéo để xoay 360° · Nháy đúp để đặt lại",
    collectionZh: "Ảnh 360°",
    collection: rear ? "Hai góc chụp" : "Mặt sau mô phỏng",
    modelUrl,
    posterUrl,
    pitchLimits: [-25, 25],
    defaultView: full,
    presets: [
      full,
      pose("detail", "Cận cảnh", 0, distance * 0.55),
      pose("side", "Nghiêng", 90, distance),
      pose("back", "Mặt sau", 180, distance),
    ],
  };
}

let sourcePhoto,
  revision = 0,
  previousURL,
  timer;
window.photoStudio = (select, catalog) => {
  if (!catalog) return;
  const input = document.querySelector("#photo");
  const rearInput = document.querySelector("#rear");
  const status = document.querySelector("output");
  function report(message) {
    clearTimeout(timer);
    status.textContent = message;
    status.hidden = false;
    timer = setTimeout(() => (status.hidden = true), 4000);
  }
  async function open(file, rear) {
    if (!file) return;
    const request = ++revision;
    report("Đang dựng mô hình 360° trên thiết bị…");
    try {
      const look = await makePhoto(file, rear);
      if (request !== revision) return URL.revokeObjectURL(look.modelUrl);
      if (previousURL) URL.revokeObjectURL(previousURL);
      previousURL = look.modelUrl;
      sourcePhoto = file;
      select(look);
      history.replaceState({}, "", location.pathname);
      report(
        rear
          ? "Đã ghép ảnh mặt sau"
          : "Mặt sau mô phỏng · Có thể thêm ảnh chụp từ phía sau",
      );
    } catch {
      if (request === revision)
        report(
          "Không đọc được ảnh. Hãy thử ảnh JPG, PNG hoặc WebP có nội dung.",
        );
    }
  }
  rearInput.onchange = () => {
    if (rearInput.files[0]) open(sourcePhoto, rearInput.files[0]);
    rearInput.value = "";
  };
  input.onchange = () => {
    open(input.files[0]);
    input.value = "";
  };
  window.ondragover = (event) => event.preventDefault();
  window.ondrop = (event) => {
    event.preventDefault();
    open(event.dataTransfer.files[0]);
  };
  return () => {
    rearInput.onchange =
      input.onchange =
      window.ondragover =
      window.ondrop =
        null;
  };
};
