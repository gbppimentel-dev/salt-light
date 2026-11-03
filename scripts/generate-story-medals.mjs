import { writeFile } from "node:fs/promises";
import { ACHIEVEMENTS } from "../src/lib/achievements.js";
const cream = "#f0ead0",
  gold = "#d7ba78",
  sage = "#a5c4a4",
  green = "#285543";
const glyphs = {
  sun: `<circle cx="32" cy="30" r="13" fill="${cream}"/><path d="M32 5v6M32 49v6M7 30h6M51 30h6M14 12l5 5M46 44l5 5M14 49l5-5M46 17l5-5" stroke="${gold}" stroke-width="4" stroke-linecap="round"/>`,
  sprout: `<path d="M32 53V30C16 32 9 20 10 12C25 10 34 19 32 30C32 16 45 10 55 14C54 26 46 34 32 33" fill="${cream}"/><path d="M32 31v22M19 53h26" stroke="${gold}" stroke-width="4" stroke-linecap="round"/>`,
  ark: `<path d="M7 34h50L47 48H19Z" fill="${cream}"/><path d="M21 23h25v11H21Z" fill="${gold}"/><path d="m18 23 15-13 16 13Z" fill="${cream}"/><path d="M8 54c8-7 15 7 23 0s15 7 24 0" stroke="${sage}" stroke-width="3" fill="none"/>`,
  tower: `<path d="M17 45h31v10H17ZM21 29h23v14H21ZM26 12h13v15H26Z" fill="${cream}"/><path d="M18 45h29M23 29h19" stroke="${gold}" stroke-width="3"/><path d="M29 48h8v7h-8ZM29 32h7v9h-7Z" fill="${green}"/>`,
  waves: `<path d="M13 13c-15 11 16 16 0 28s1 14 1 14M51 13c15 11-16 16 0 28s-1 14-1 14" stroke="${cream}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M32 9v42m-7-7 7 9 7-9" stroke="${gold}" stroke-width="4" fill="none"/>`,
  grain: `<path d="M31 54V11M31 26C15 27 12 20 13 14c12-1 18 4 18 12ZM31 40C16 40 12 34 13 28c12-2 18 4 18 12ZM33 22c14 1 18-6 17-12-11-1-17 5-17 12ZM33 36c14 1 18-6 17-12-11-1-17 5-17 12Z" fill="${cream}" stroke="${gold}" stroke-width="2"/>`,
  fish: `<path d="M15 32C25 11 45 12 57 32 43 51 25 53 15 32L5 21v22Z" fill="${cream}"/><circle cx="46" cy="29" r="3" fill="${green}"/><path d="m30 18 8 12-9 15" stroke="${gold}" stroke-width="3" fill="none"/>`,
  window: `<path d="M13 53V26a19 19 0 0 1 38 0v27Z" fill="${cream}"/><path d="M32 10v43M13 30h38" stroke="${green}" stroke-width="5"/><path d="m13 31 14 6v16H13Zm38 0-14 6v16h14Z" fill="${gold}"/>`,
  music: `<path d="M27 44V14l25-5v29" stroke="${cream}" stroke-width="6" fill="none"/><path d="m27 21 25-5" stroke="${gold}" stroke-width="5"/><ellipse cx="19" cy="46" rx="10" ry="7" fill="${cream}"/><ellipse cx="44" cy="40" rx="10" ry="7" fill="${cream}"/>`,
  scroll: `<path d="M13 12h32v39H21V22H13Z" fill="${cream}"/><path d="M13 12a6 6 0 0 1 0 12M45 12a6 6 0 0 1 6 6v29a6 6 0 0 1-6 6H21" stroke="${gold}" stroke-width="4" fill="none"/><path d="M28 25h11M28 33h11M28 41h7" stroke="${green}" stroke-width="3"/>`,
  heart: `<path d="M32 51 11 30C-2 13 20 1 32 18 44 1 66 13 53 30Z" fill="${cream}"/><path d="M32 25v17M24 33h16" stroke="${gold}" stroke-width="4" stroke-linecap="round"/>`,
  loaves: `<path d="M11 25c-5-16 46-16 42 0v8H11Z" fill="${gold}"/><path d="m22 14-2 9m12-10-2 10m13-8-3 8" stroke="${cream}" stroke-width="3"/><path d="M13 46c9-11 20-10 29 0-9 11-20 11-29 0L5 39v14Zm27 7c6-9 13-9 20 0-6 9-14 8-20 0l-5-5v11Z" fill="${cream}"/>`,
  seed: `<path d="M33 51V28C20 29 14 22 15 15c12-1 19 4 18 13 0-14 9-20 20-17-1 12-9 19-20 18" fill="${cream}"/><ellipse cx="19" cy="52" rx="7" ry="5" fill="${gold}"/><path d="M29 52h23" stroke="${gold}" stroke-width="3"/>`,
  road: `<path d="M24 58c34-18-20-22 17-48M34 58c34-18-20-22 17-48" stroke="${cream}" stroke-width="3" fill="none"/><circle cx="15" cy="21" r="5" fill="${gold}"/><circle cx="28" cy="17" r="5" fill="${gold}"/><path d="M15 28v15M28 24v15" stroke="${gold}" stroke-width="5" stroke-linecap="round"/>`,
  field: `<path d="M8 12h21v19H8Zm27 0h21v19H35ZM8 37h21v19H8Zm27 0h21v19H35Z" fill="${cream}"/><path d="m15 22 5-5 4 5m18 0 5-5 4 5M15 47l5-5 4 5m18 0 5-5 4 5" stroke="${gold}" stroke-width="3" fill="none"/>`,
  seasons: `<path d="M32 8a24 24 0 0 1 24 24H32Z" fill="${gold}"/><path d="M56 32a24 24 0 0 1-24 24V32Z" fill="${cream}"/><path d="M32 56A24 24 0 0 1 8 32h24Z" fill="${sage}"/><path d="M8 32A24 24 0 0 1 32 8v24Z" fill="${cream}"/><circle cx="32" cy="32" r="8" fill="${green}"/>`,
  rest: `<path d="M42 8c-24 0-28 31-8 39C7 49 2 11 26 5c1 15 15 20 16 3Z" fill="${cream}"/><path d="M12 53h42M19 45v8M47 45v8" stroke="${gold}" stroke-width="4" stroke-linecap="round"/>`,
  lamp: `<path d="M22 20V14a10 10 0 0 1 20 0v6" stroke="${gold}" stroke-width="4" fill="none"/><path d="m17 23 5 27h20l5-27Z" fill="${cream}"/><path d="M16 22h32M22 54h20" stroke="${gold}" stroke-width="4"/><path d="M32 28v15m-5-7h10" stroke="${green}" stroke-width="3"/>`,
  shield: `<path d="m32 7 22 8v20c0 11-14 19-22 22C24 54 10 46 10 35V15Z" fill="${cream}"/><path d="M32 15v31M19 29h26" stroke="${gold}" stroke-width="5"/>`,
  letters: `<path d="M7 25h40v28H7Z" fill="${cream}"/><path d="m8 26 19 15 19-15" stroke="${gold}" stroke-width="3" fill="none"/><path d="M19 11h38v28H47V25H19Z" fill="${gold}"/><path d="m20 12 18 12 18-12" stroke="${cream}" stroke-width="3" fill="none"/>`,
  book: `<path d="M31 17C20 9 12 11 6 14v35c12-5 19-2 25 3Zm3 0c11-8 19-6 25-3v35c-12-5-19-2-25 3Z" fill="${cream}"/><path d="M32 18v36M26 6h12M32 1v11" stroke="${gold}" stroke-width="3"/>`,
  lighthouse: `<path d="m25 24-8 32h30l-8-32Z" fill="${gold}"/><path d="M24 13h16v12H24Z" fill="${cream}"/><path d="m21 13 11-9 11 9Z" fill="${gold}"/><path d="m20 19-16-6v12Zm24 0 16-6v12Z" fill="${cream}"/><path d="M32 29v17m-6-10h12" stroke="${green}" stroke-width="3"/>`,
  fruit: `<path d="M32 56V10M17 18l15 10 15-10M13 37l19 7 19-7" stroke="${gold}" stroke-width="3"/><g fill="${cream}"><circle cx="17" cy="16" r="6"/><circle cx="32" cy="10" r="6"/><circle cx="47" cy="16" r="6"/><circle cx="13" cy="35" r="6"/><circle cx="32" cy="30" r="6"/><circle cx="51" cy="35" r="6"/><circle cx="19" cy="49" r="6"/><circle cx="45" cy="49" r="6"/><circle cx="32" cy="48" r="6"/></g>`,
  check: `<path d="m10 31 15 16L55 15" stroke="${cream}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  level: `<path d="M7 48h16v10H7Zm16-13h17v23H23Zm17-14h17v37H40Z" fill="${cream}"/><path d="m28 6 3 7 8 2-8 3-3 8-3-8-8-3 8-2Z" fill="${gold}"/>`,
  flame: `<path d="M35 5C44 25 58 28 51 46 46 61 17 60 13 43 10 30 23 24 24 13c10 6 10 13 8 20 9-7 8-16 3-28Z" fill="${cream}"/><path d="M32 32c9 9 14 19 2 22-13-1-12-11-2-22Z" fill="${gold}"/>`,
};
const extra = {
  rainbow:
    '<path d="M8 50V34a24 24 0 0 1 48 0v16M17 50V34a15 15 0 0 1 30 0v16M26 50V34a6 6 0 0 1 12 0v16" fill="none" stroke-width="5"/>',
  dove: '<path d="M8 44c12-1 13-9 14-16L12 13c13-2 25 4 28 13l12-4 8 7-13 9C36 54 20 53 8 44Z"/><path d="m20 33 17 3" stroke="#285543" stroke-width="3"/>',
  well: '<path d="M12 32h40v23H12Z"/><path d="M8 17 32 4l24 13M17 19v13m30-13v13M30 15v24" fill="none" stroke-width="4"/><path d="M26 38h11l-2 10h-7Z" fill="#285543"/>',
  gate: '<path d="M7 56V18L17 9l10 9v38m10 0V18L47 9l10 9v38M17 26h30M17 38h30" fill="none" stroke-width="6"/>',
  feet: '<path d="M16 9c-11 9-9 26 0 26 8 0 10-20 0-26Zm3 30c-10-3-13 12-6 15s12-12 6-15ZM45 9c11 9 9 26 0 26-8 0-10-20 0-26Zm-3 30c10-3 13 12 6 15s-12-12-6-15Z"/>',
  star: '<path d="m32 4 8 18 20 3-15 14 4 21-17-11-18 11 4-21L3 25l21-3Z"/>',
  house:
    '<path d="m4 28 28-23 28 23-6 6-5-4v27H15V30l-5 4Z"/><path d="M27 35h10v22H27Z" fill="#285543"/>',
  cloak:
    '<path d="m22 7-17 45 18 5 9-11 9 11 18-5L42 7l-10 7Z"/><path d="M32 18v25M22 7l10 7 10-7" fill="none" stroke="#285543" stroke-width="4"/>',
  mountain:
    '<path d="m3 54 20-36 9 14L43 8l19 46Z"/><path d="m34 27 9-19 10 24-10-6Z" fill="#d7ba78"/>',
  cup: '<path d="M17 9h30l-4 23c-2 9-20 9-22 0ZM32 39v15M19 55h26" stroke-width="5"/>',
  basket:
    '<path d="M7 27h50L49 55H15ZM20 27l12-20 12 20" stroke-width="4"/><path d="M20 34v14m12-14v14m12-14v14" stroke="#285543" stroke-width="3"/>',
  chain:
    '<path d="m15 35-4 4a10 10 0 0 0 14 14l10-10a10 10 0 0 0-14-14m28 0 4-4A10 10 0 0 0 39 11L29 21a10 10 0 0 0 14 14M22 42l20-20" fill="none" stroke-width="7"/>',
  door: '<path d="M12 57V17a20 20 0 0 1 40 0v40Z"/><path d="M24 16 45 9v48H24Z" fill="#285543"/><circle cx="31" cy="37" r="2"/>',
  fountain:
    '<path d="M32 56V25M10 23c10-18 18-5 22 7 4-12 12-25 22-7M9 46h46l-6 11H15Z" fill="none" stroke-width="5"/><path d="M14 29v8m36-8v8" stroke-width="4"/>',
  hand: '<path d="M20 34V14c0-6 7-6 7 0v14V7c0-6 7-6 7 0v21V11c0-6 7-6 7 0v18-9c0-6 7-6 7 0v22c0 20-27 20-31 7L8 34c-3-8 4-11 9-4Z"/>',
  trumpet:
    '<path d="m8 30 29-8 18-15v43L37 36 8 35ZM21 37v15h12V37"/><path d="M46 15v27" stroke="#285543" stroke-width="3"/>',
  stone:
    '<path d="m10 25 12-10 18-7 17 14-1 25-15 9-28-5-9-13Z"/><path d="m14 27 18-7 15 6-8 18-20-2Z" fill="#d7ba78"/>',
  tree: '<path d="M27 59V42C-4 41 3 20 18 21 11-1 41-4 44 16c24-4 24 31-8 28v15Z"/>',
  sword:
    '<path d="m42 5 14 3-3 14-24 24-11-11ZM13 38l16 16M21 46 9 58" stroke-width="6"/><path d="m29 34 17-18" stroke="#285543" stroke-width="3"/>',
  crown:
    '<path d="m7 18 14 9L32 7l11 20 14-9-6 34H13Z"/><path d="M15 44h34" stroke="#285543" stroke-width="4"/>',
  jar: '<path d="M25 5h14v12c27 22 16 42-7 42S-2 39 25 17Z"/><path d="M22 12h20M21 37h22" stroke="#285543" stroke-width="4"/>',
  axe: '<path d="m16 55 29-44M21 9c8-8 24 0 32 10L36 38C23 34 16 22 21 9Z" stroke-width="6"/><path d="M27 14c-4 7 0 14 7 18" fill="none" stroke="#285543" stroke-width="3"/>',
  wall: '<path d="M6 10h13v9h8v-9h12v9h8v-9h12v45H6Z"/><path d="M6 34h53M21 20v14m21 0v21" stroke="#285543" stroke-width="3"/>',
  ear: '<path d="M20 20C18-3 55-2 51 26c-2 13-15 9-15 23 0 14-21 12-20-2" fill="none" stroke-width="6"/><path d="M29 21c-1-10 14-10 13 1-1 7-9 7-9 14" fill="none" stroke-width="4"/>',
  anchor:
    '<path d="M32 18v37M9 35v10c10 16 36 16 46 0V35M18 27h28" fill="none" stroke-width="5"/><circle cx="32" cy="10" r="7" fill="none" stroke-width="5"/>',
  sheep:
    '<path d="M10 43C-3 34 5 19 17 22c-2-16 22-19 26-4 18-5 25 16 11 23-1 11-41 14-44 2Z"/><path d="M43 28h15v20H43Z" fill="#d7ba78"/><path d="M17 46v12m23-11v11" stroke-width="5"/>',
  boat: '<path d="M5 41h54L47 56H16ZM30 37V5l25 28H35V9L12 32h15"/><path d="M6 60h50" stroke-width="3"/>',
  chest:
    '<path d="M8 28h48v28H8ZM8 24c0-25 48-25 48 0Z"/><path d="M8 33h48M29 26h7v17h-7Z" stroke="#285543" stroke-width="4"/>',
  pearl:
    '<path d="M6 33 15 12l17 10 17-10 10 21-6 23H13Z" fill="#d7ba78"/><circle cx="32" cy="37" r="13"/>',
  coins:
    '<ellipse cx="24" cy="44" rx="19" ry="12"/><ellipse cx="42" cy="19" rx="16" ry="12"/><path d="M7 38v10m35-39v20M26 15v8m32-8v8" stroke-width="4"/>',
  net: '<path d="M8 12h48L47 55H17ZM11 25h42M15 40h34M21 12l6 43m16-43-6 43" fill="none" stroke-width="4"/>',
  key: '<circle cx="22" cy="21" r="14" fill="none" stroke-width="7"/><path d="m33 33 25 25m-8-8 6-6m-14-2 6-6" stroke-width="7"/>',
  vine: '<path d="M29 58C53 30 7 31 32 6M30 40C5 44 1 27 8 22c15-3 24 5 22 18ZM33 29c26 6 30-10 23-16-14-3-24 5-23 16Z" stroke-width="3"/>',
  cloud: '<path d="M16 49C-7 46 0 20 18 23 15-1 49-1 48 22c23-4 24 27 3 27Z"/>',
  ladder:
    '<path d="M17 5v54M47 5v54M17 14h30M17 27h30M17 40h30M17 53h30" fill="none" stroke-width="5"/>',
  flag: '<path d="M14 58V5m1 2c17-11 20 13 39 2v28c-19 11-22-13-39-2Z" stroke-width="4"/>',
};
for (const [key, body] of Object.entries(extra))
  glyphs[key] =
    `<g fill="${cream}" stroke="${cream}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
const escape = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;");
for (const achievement of ACHIEVEMENTS.filter((item) => item.icon.endsWith(".svg"))) {
  const tier = achievement.tier;
  const emblem =
    achievement.emblem ||
    { level: "level", goals: "check", devotions: "book", streak: "flame", faith: "sprout" }[
      achievement.seriesId
    ] ||
    "sun";
  const rays =
    tier >= 5
      ? Array.from({ length: tier === 6 ? 16 : 10 }, (_, i) => {
          const angle = (i * 360) / (tier === 6 ? 16 : 10),
            length = achievement.criteria.type === "story" ? 6 : 4 + (achievement.seriesStep % 4);
          return `<path d="M64 1v${length}" transform="rotate(${angle} 64 61)" stroke="${gold}" stroke-width="2.5"/>`;
        }).join("")
      : "";
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 144" width="256" height="288"><title>${escape(achievement.name)}</title>${rays}<path d="m32 94-5 42 18-11 14 14 5-39m0 0 6 39 14-14 18 11-7-42" fill="${tier >= 4 ? gold : sage}"/><path d="M37 8h54l25 25v54l-25 25H37L12 87V33Z" fill="${tier >= 3 ? gold : sage}"/><path d="M40 15h48l21 21v48l-21 21H40L19 84V36Z" fill="${green}"/>${tier >= 4 ? `<path d="M42 21h44l17 17v44l-17 17H42L25 82V38Z" fill="none" stroke="${cream}" stroke-width="1.8"/>` : ""}<g transform="translate(32 28)">${glyphs[emblem] || glyphs.sun}</g>${tier >= 5 ? `<path d="m20 71 5 4-3 7 7 1-1 7 7-1m73-18-5 4 3 7-7 1 1 7-7-1" fill="none" stroke="${gold}" stroke-width="3"/>` : ""}<path d="M40 107h48v14H40Z" fill="${tier >= 3 ? gold : sage}"/><text x="64" y="117" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" font-weight="800" fill="${green}">${achievement.criteria.type === "story" ? ["I", "II", "III", "IV", "V", "VI"][tier - 1] : achievement.milestoneValue.toLocaleString("en-US")}</text></svg>`;
  await writeFile(new URL(`../public${achievement.icon}`, import.meta.url), icon);
}
console.log(
  `Generated ${ACHIEVEMENTS.filter((item) => item.icon.endsWith(".svg")).length} vector award medals.`,
);
