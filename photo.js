// Convert a decoded raster to a local SPZ v3 relief for the same Gaussian viewer.
function encodeRelief(pixels, light, width, height) {
  let count = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 12) count++;
  if (!count) throw Error("Ảnh hoàn toàn trong suốt.");
  const bytes = new Uint8Array(16 + count * 20);
  const view = new DataView(bytes.buffer);
  bytes.set([78, 71, 83, 80, 3]);
  view.setUint32(8, count, true);
  bytes[13] = 16;
  const alpha = 16 + count * 9,
    color = alpha + count;
  const scale = color + count * 3,
    rotation = scale + count * 3;
  const size = Math.max(width, height);
  const radius = Math.round((Math.log(0.75 / size) + 10) * 16);
  function fixed24(offset, value) {
    const v = Math.round(value * 65536);
    bytes[offset] = v;
    bytes[offset + 1] = v >> 8;
    bytes[offset + 2] = v >> 16;
  }
  let n = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (pixels[i + 3] <= 12) continue;
      const u = (x + 0.5) / width - 0.5,
        v = 0.5 - (y + 0.5) / height;
      const luminance = (light[i] + 2 * light[i + 1] + light[i + 2]) / 1020;
      const depth =
        Math.exp(-7 * u * u - 3 * v * v) * (0.072 + 0.045 * luminance);
      fixed24(16 + n * 9, (u * width) / size);
      fixed24(19 + n * 9, (v * height) / size);
      fixed24(22 + n * 9, depth);
      bytes[alpha + n] = pixels[i + 3];
      for (let k = 0; k < 3; k++) {
        bytes[color + n * 3 + k] = Math.round(
          127.5 + ((pixels[i + k] - 127.5) * 0.15) / 0.28209479,
        );
        bytes[scale + n * 3 + k] = radius;
      }
      bytes[rotation + n * 4 + 3] = 192;
      n++;
    }
  return bytes;
}

async function makePhoto(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const ratio = 620 / Math.max(image.width, image.height);
  const w = (canvas.width = Math.max(1, Math.round(image.width * ratio)));
  const h = (canvas.height = Math.max(1, Math.round(image.height * ratio)));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  image.close();
  const posterUrl = canvas.toDataURL("image/webp", 0.9);
  const rgb = ctx.getImageData(0, 0, w, h).data;
  ctx.filter = "blur(10px)";
  ctx.drawImage(canvas, 0, 0);
  const data = encodeRelief(rgb, ctx.getImageData(0, 0, w, h).data, w, h);
  const stream = new Blob([data])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const modelUrl = URL.createObjectURL(await new Response(stream).blob());
  const distance = (4.9 * Math.max(h, (w * innerHeight) / innerWidth)) / 620;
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
    mode: "photo",
    number: "12",
    title: "Ảnh của bạn",
    titleEn: "Hiệu ứng chiều sâu",
    subtitle: "Xoay nhẹ để xem ảnh nổi · Nháy đúp để đặt lại",
    collectionZh: "Ảnh nổi",
    collection: "Trên thiết bị",
    modelUrl,
    posterUrl,
    pitchLimits: [-25, 25],
    defaultView: full,
    presets: [
      full,
      pose("detail", "Cận cảnh", 0, distance * 0.55),
      pose("side", "Góc nghiêng", 28, distance),
    ],
  };
}

let revision = 0,
  previousURL,
  timer;
window.photoStudio = (select, catalog) => {
  if (!catalog) return;
  const input = document.querySelector("#photo");
  const status = document.querySelector("output");
  function report(message) {
    clearTimeout(timer);
    status.textContent = message;
    status.hidden = false;
    timer = setTimeout(() => (status.hidden = true), 4000);
  }
  async function open(file) {
    if (!file) return;
    const request = ++revision;
    report("Đang dựng ảnh nổi trên thiết bị…");
    try {
      const look = await makePhoto(file);
      if (request !== revision) return URL.revokeObjectURL(look.modelUrl);
      if (previousURL) URL.revokeObjectURL(previousURL);
      previousURL = look.modelUrl;
      select(look);
      history.replaceState({}, "", location.pathname);
      report("Ảnh nổi từ một góc chụp · Chỉ lưu trong phiên này");
    } catch {
      if (request === revision)
        report(
          "Không đọc được ảnh. Hãy thử ảnh JPG, PNG hoặc WebP có nội dung.",
        );
    }
  }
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
    input.onchange = window.ondragover = window.ondrop = null;
  };
};
