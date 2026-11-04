const WIDTH = 1200;
const PADDING = 88;
const MAX_HEIGHT = 4096;
const LINE_HEIGHT = 44;
const FOOTER_HEIGHT = 160;
const FONTS = {
  reference: '600 48px "Fraunces", Georgia, serif',
  body: '400 28px "DM Sans", Arial, sans-serif',
  author: '500 22px "DM Sans", Arial, sans-serif',
};
const graphemes =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

export function wrapDevotionText(value, measure, maxWidth) {
  if (!(maxWidth > 0)) throw new Error("The export has no room for text.");
  const lines = [];
  for (const paragraph of String(value)
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ")
    .split("\n")) {
    let line = "";
    const tokens = paragraph.match(/\s+|\S+/gu) || [];
    for (const token of tokens) {
      if (measure(line + token) <= maxWidth) {
        line += token;
        continue;
      }
      if (line.trim()) lines.push(line.trimEnd());
      line = "";
      if (!token.trim()) continue;
      const segments = graphemes
        ? Array.from(graphemes.segment(token), (part) => part.segment)
        : Array.from(token);
      for (const segment of segments) {
        if (measure(segment) > maxWidth) throw new Error("A character is too wide for the export.");
        if (line && measure(line + segment) > maxWidth) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

function devotionDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (!match) throw new Error("This reflection needs a valid saved date before downloading.");
  const [, year, month, day] = match.map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day)
    throw new Error("This reflection needs a valid saved date before downloading.");
  return new Intl.DateTimeFormat("en", { dateStyle: "full" }).format(date);
}

export function planDevotionExport(entry, { author = "", measure, maxHeight = MAX_HEIGHT } = {}) {
  if (!entry || !String(entry.notes || "").trim())
    throw new Error("Choose a saved reflection to download.");
  if (typeof measure !== "function") throw new Error("Text measurement is unavailable.");
  if (!Number.isFinite(maxHeight) || maxHeight <= 0)
    throw new Error("The export has no room for a devotion image.");
  const contentWidth = WIDTH - PADDING * 2;
  const reference = String(entry.bible_verse || "").trim() || "Daily Devotion";
  const authorName = String(author || "").trim();
  const referenceLines = wrapDevotionText(
    reference,
    (text) => measure(text, FONTS.reference),
    contentWidth,
  );
  const authorLines = authorName
    ? wrapDevotionText(
        `A reflection by ${authorName}`,
        (text) => measure(text, FONTS.author),
        contentWidth,
      )
    : [];
  const dateLabel = devotionDate(entry.date);
  const dateY = 235 + referenceLines.length * 58 + 8;
  const authorY = dateY + 40;
  const labelY = (authorLines.length ? authorY + authorLines.length * 32 : dateY + 18) + 45;
  const bodyY = labelY + 42;
  const capacity = Math.floor((maxHeight - bodyY - FOOTER_HEIGHT) / LINE_HEIGHT);
  if (capacity < 1) throw new Error("The reference is too long to fit on a devotion image.");
  const lines = wrapDevotionText(entry.notes, (text) => measure(text, FONTS.body), contentWidth);
  const pages = [];
  for (let index = 0; index < lines.length; index += capacity) {
    const content = lines.slice(index, index + capacity);
    pages.push({
      lines: content,
      height: Math.min(
        maxHeight,
        Math.max(960, bodyY + content.length * LINE_HEIGHT + FOOTER_HEIGHT),
      ),
    });
  }
  const referenceSlug =
    reference
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 80) || "reflection";
  return {
    width: WIDTH,
    referenceLines,
    authorLines,
    dateLabel,
    dateY,
    authorY,
    labelY,
    bodyY,
    pages,
    filename: `devotion-${entry.date}-${referenceSlug}`,
  };
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ZIP method 0 stores the already-compressed PNGs without another compression dependency.
export function createStoredZip(files) {
  if (!files.length || files.length > 65535)
    throw new Error("Too many devotion images to download.");
  const localParts = [],
    directoryParts = [];
  let offset = 0,
    directorySize = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const bytes = file.bytes;
    if (!(bytes instanceof Uint8Array) || bytes.length > 0xffffffff || name.length > 65535)
      throw new Error("A devotion image is too large to download.");
    const checksum = crc32(bytes);
    const local = new Uint8Array(30 + name.length),
      localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(12, 0x0021, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, bytes.length, true);
    localView.setUint32(22, bytes.length, true);
    localView.setUint16(26, name.length, true);
    local.set(name, 30);
    localParts.push(local, bytes);
    const directory = new Uint8Array(46 + name.length),
      directoryView = new DataView(directory.buffer);
    directoryView.setUint32(0, 0x02014b50, true);
    directoryView.setUint16(4, 20, true);
    directoryView.setUint16(6, 20, true);
    directoryView.setUint16(8, 0x0800, true);
    directoryView.setUint16(14, 0x0021, true);
    directoryView.setUint32(16, checksum, true);
    directoryView.setUint32(20, bytes.length, true);
    directoryView.setUint32(24, bytes.length, true);
    directoryView.setUint16(28, name.length, true);
    directoryView.setUint32(42, offset, true);
    directory.set(name, 46);
    directoryParts.push(directory);
    directorySize += directory.length;
    offset += local.length + bytes.length;
    if (offset + directorySize > 0xffffffff)
      throw new Error("This reflection is too large for one download.");
  }
  const end = new Uint8Array(22),
    endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, directorySize, true);
  endView.setUint32(16, offset, true);
  return new Blob([...localParts, ...directoryParts, end], { type: "application/zip" });
}

async function loadMark() {
  return new Promise((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => resolve(null), 3000);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    image.src = "/brand-mark.png";
  });
}

function drawDevotionPage(canvas, plan, page, index, mark) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not create a devotion image.");
  const forest = "#214b3c",
    cream = "#f7f4e8",
    gold = "#dfc78d",
    sage = "#b9cbb3";
  ctx.fillStyle = forest;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.roundRect(24, 24, canvas.width - 48, canvas.height - 48, 32);
  ctx.fill();
  ctx.fillStyle = forest;
  ctx.beginPath();
  ctx.roundRect(40, 40, canvas.width - 80, 145, 23);
  ctx.fill();
  if (mark) ctx.drawImage(mark, 80, 72, 72, 72);
  ctx.fillStyle = cream;
  ctx.font = '800 36px "Manrope", Arial, sans-serif';
  ctx.fillText("salt & light", mark ? 172 : PADDING, 119);
  ctx.textAlign = "right";
  ctx.fillStyle = gold;
  ctx.font = '700 17px "Manrope", Arial, sans-serif';
  ctx.fillText("DEVOTION JOURNAL", canvas.width - PADDING, 105);
  ctx.fillStyle = sage;
  ctx.font = '400 16px "DM Sans", Arial, sans-serif';
  ctx.fillText("A little more faith, every day.", canvas.width - PADDING, 136);
  ctx.textAlign = "left";
  ctx.fillStyle = forest;
  ctx.font = FONTS.reference;
  plan.referenceLines.forEach((line, row) => ctx.fillText(line, PADDING, 235 + row * 58));
  ctx.fillStyle = "#637364";
  ctx.font = '500 24px "DM Sans", Arial, sans-serif';
  ctx.fillText(plan.dateLabel, PADDING, plan.dateY);
  ctx.fillStyle = forest;
  ctx.font = FONTS.author;
  plan.authorLines.forEach((line, row) => ctx.fillText(line, PADDING, plan.authorY + row * 32));
  ctx.fillStyle = "#94743d";
  ctx.font = '800 16px "Manrope", Arial, sans-serif';
  ctx.fillText(index ? "MY REFLECTION · CONTINUED" : "MY REFLECTION", PADDING, plan.labelY);
  ctx.fillStyle = "#293e33";
  ctx.font = FONTS.body;
  page.lines.forEach((line, row) => ctx.fillText(line, PADDING, plan.bodyY + row * LINE_HEIGHT));
  ctx.strokeStyle = "#214b3c2b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PADDING, canvas.height - 132);
  ctx.lineTo(canvas.width - PADDING, canvas.height - 132);
  ctx.stroke();
  ctx.fillStyle = forest;
  ctx.font = 'italic 500 24px "Fraunces", Georgia, serif';
  ctx.fillText("Rooted in faith. Made to shine.", PADDING, canvas.height - 86);
  ctx.font = '600 13px "Manrope", Arial, sans-serif';
  ctx.fillStyle = "#637364";
  ctx.fillText("SALT & LIGHT · LIFECITY CHURCH OF CHRIST", PADDING, canvas.height - 55);
  if (plan.pages.length > 1) {
    ctx.textAlign = "right";
    ctx.fillText(`${index + 1} / ${plan.pages.length}`, canvas.width - PADDING, canvas.height - 61);
    ctx.textAlign = "left";
  }
}

export async function buildDevotionExport(entry, { author = "" } = {}) {
  await document.fonts?.ready;
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not create a devotion image.");
  const plan = planDevotionExport(entry, {
    author,
    measure: (text, font) => {
      ctx.font = font;
      return ctx.measureText(text).width;
    },
  });
  const mark = await loadMark();
  const files = [];
  for (const [index, page] of plan.pages.entries()) {
    canvas.width = plan.width;
    canvas.height = page.height;
    drawDevotionPage(canvas, plan, page, index, mark);
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(new Error("Your devotion image could not be prepared.")),
        "image/png",
      ),
    );
    const suffix = plan.pages.length > 1 ? `-${String(index + 1).padStart(2, "0")}` : "";
    files.push({ name: `${plan.filename}${suffix}.png`, blob });
  }
  canvas.width = canvas.height = 0;
  if (files.length === 1) return { blob: files[0].blob, filename: files[0].name, pageCount: 1 };
  const archiveFiles = await Promise.all(
    files.map(async (file) => ({
      name: file.name,
      bytes: new Uint8Array(await file.blob.arrayBuffer()),
    })),
  );
  return {
    blob: createStoredZip(archiveFiles),
    filename: `${plan.filename}.zip`,
    pageCount: files.length,
  };
}

export function downloadDevotionFile({ blob, filename }) {
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
