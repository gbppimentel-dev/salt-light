import { ACHIEVEMENTS } from "./achievements.js";
import { EQUIPMENT, getJobById, getLevelFromXP, getTitle } from "./game-data.js";

export const PROFILE_PALETTES = [
  { id: "forest", name: "Woodland", ink: "#1c4437", wash: "#d8dfcb" },
  { id: "sage", name: "Morning Sage", ink: "#3c5a4d", wash: "#e2e7d8" },
  { id: "ochre", name: "Golden Hour", ink: "#5c5034", wash: "#e5d9bd" },
];
const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
export async function renderJourneyCard(character, profile = {}) {
  await document.fonts.ready;
  const job = getJobById(character.current_job),
    level = getLevelFromXP(character.total_xp || 0),
    palette = PROFILE_PALETTES.find((item) => item.id === profile.palette) || PROFILE_PALETTES[0];
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  const cream = "#f4f0dc",
    gold = "#d9bb7a",
    sage = "#b4ceba";
  const text = (value, x, y, size = 20, color = cream, font = "Manrope", weight = "500") => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillText(String(value), x, y);
  };
  function wrap(value, x, y, width, lineHeight, size = 20, color = cream) {
    ctx.font = `400 ${size}px "DM Sans"`;
    ctx.fillStyle = color;
    let line = "",
      row = y;
    for (const word of String(value).split(/\s+/)) {
      if (ctx.measureText(line + word).width > width && line) {
        ctx.fillText(line.trim(), x, row);
        row += lineHeight;
        line = "";
      }
      line += word + " ";
    }
    if (line) ctx.fillText(line.trim(), x, row);
    return row;
  }
  const box = (x, y, w, h, r, fill, stroke) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, 1200, 800);
  box(18, 18, 1164, 764, [35, 65, 35, 35], palette.ink);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(18, 18, 1164, 764, [35, 65, 35, 35]);
  ctx.clip();
  ctx.fillStyle = "#ffffff06";
  for (let x = 35; x < 1200; x += 28)
    for (let y = 32; y < 800; y += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  ctx.strokeStyle = "#e5c87c17";
  ctx.lineWidth = 32;
  ctx.beginPath();
  ctx.arc(1130, 60, 225, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const [logo, crest] = await Promise.all([loadImage("/brand-mark.png"), loadImage(job.icon)]);
  ctx.drawImage(logo, 58, 45, 62, 62);
  text("salt", 138, 89, 34, cream, "Manrope", "800");
  text("&", 207, 90, 39, gold, "Fraunces", "italic");
  text("light", 241, 89, 34, cream, "Manrope", "800");
  ctx.textAlign = "right";
  text(character.public_id || "SALT & LIGHT", 1125, 69, 13, sage, "Manrope", "800");
  text("PLAYER CARD", 1125, 91, 10, gold, "Manrope", "800");
  ctx.textAlign = "left";
  ctx.strokeStyle = "#e5c87c44";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(58, 125);
  ctx.lineTo(1140, 125);
  ctx.stroke();
  ctx.save();
  ctx.translate(180, 258);
  ctx.rotate(-0.055);
  box(-108, -108, 216, 216, 40, "#0b2c2544", "#d4b46777");
  ctx.drawImage(crest, -90, -90, 180, 180);
  ctx.restore();
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(221, 321);
  ctx.lineTo(234, 390);
  ctx.lineTo(254, 379);
  ctx.lineTo(275, 391);
  ctx.lineTo(289, 321);
  ctx.fill();
  box(216, 306, 79, 71, 18, gold, "#f4e2a1");
  ctx.textAlign = "center";
  text("LEVEL", 255, 328, 9, palette.ink, "Manrope", "900");
  text(level.level, 255, 363, 35, palette.ink, "Manrope", "900");
  ctx.textAlign = "left";
  text(profile.title || getTitle(level.level), 340, 176, 12, sage, "Manrope", "800");
  let nameSize = 53;
  while (nameSize > 28) {
    ctx.font = `800 ${nameSize}px Manrope`;
    if (ctx.measureText(character.name).width < 770) break;
    nameSize -= 2;
  }
  text(character.name, 338, 239, nameSize, cream, "Manrope", "800");
  box(
    340,
    259,
    Math.min(430, ctx.measureText(job.name).width * 0.6 + 90),
    43,
    12,
    "#e5c87c20",
    "#d4b46755",
  );
  text(job.name, 354, 288, 25, gold, "Fraunces", "700");
  wrap(
    profile.bio || "A little courage. A little faith. A new quest every day.",
    340,
    329,
    740,
    25,
    17,
    sage,
  );
  const earned = ACHIEVEMENTS.filter((item) => character.earned_achievements?.includes(item.id));
  const featured = (
    profile.featured?.length
      ? profile.featured.map((id) => earned.find((item) => item.id === id)).filter(Boolean)
      : earned.slice(-3)
  ).slice(0, 3);
  box(58, 402, 1082, 113, 17, "#0a2c2533", "#b7cca233");
  text("TROPHY SHELF", 77, 425, 9, gold, "Manrope", "900");
  const medalImages = await Promise.all(featured.map((item) => loadImage(item.icon)));
  featured.forEach((item, index) => {
    const cell = 1082 / featured.length;
    const x = 78 + index * cell + (cell - 330) / 2;
    ctx.drawImage(medalImages[index], x, 429, 70, 79);
    wrap(item.name, x + 83, 460, 240, 18, 14, cream);
    text(item.reference || item.rarity, x + 72, 492, 10, sage, "Manrope", "600");
  });
  if (!featured.length)
    text("Your next little victory belongs here.", 80, 475, 19, sage, "Fraunces", "italic");
  const stats = [
    ["TOTAL XP", character.total_xp || 0, "#e9c46e"],
    ["FAITH", character.faith || 0, "#b8d9ad"],
    ["QUESTS DONE", character.goals_completed || 0, "#95cbd9"],
    ["SKILLS LEARNED", character.unlocked_skills?.length || 0, "#c6b4e6"],
  ];
  stats.forEach(([label, value, color], index) => {
    const x = 58 + index * 277;
    box(x, 535, 253, 92, 15, color);
    text(label, x + 17, 559, 10, palette.ink, "Manrope", "800");
    text(Number(value).toLocaleString(), x + 15, 605, 36, palette.ink, "Manrope", "900");
    ctx.fillStyle = palette.ink + "17";
    ctx.beginPath();
    ctx.arc(x + 225, 580, 29, 0, Math.PI * 2);
    ctx.fill();
  });
  const gear = EQUIPMENT.filter((item) => character.equipped_items?.includes(item.id));
  const images = await Promise.all(gear.map((item) => loadImage(item.icon)));
  text("YOUR LOADOUT", 60, 653, 9, gold, "Manrope", "900");
  for (let index = 0; index < 6; index++) {
    const x = 58 + index * 183;
    box(x, 665, 167, 57, 11, "#0b2d2633", "#c3d3a222");
    if (gear[index]) {
      ctx.drawImage(images[index], x + 7, 672, 39, 39);
      wrap(gear[index].name, x + 52, 688, 105, 14, 10, cream);
    } else {
      text("+", x + 18, 700, 22, "#a8c7ae55", "Manrope", "600");
      text("OPEN SLOT", x + 52, 698, 8, "#abc6ac77", "Manrope", "800");
    }
  }
  text("Let your light shine.", 60, 759, 22, cream, "Fraunces", "italic");
  ctx.textAlign = "right";
  text("MATTHEW 5:16", 1132, 755, 10, sage, "Manrope", "700");
  return canvas.toDataURL("image/png");
}
