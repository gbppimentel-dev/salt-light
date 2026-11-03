import { BIBLE_BOOKS } from "./bible-data.js";

export function parsePassage(reference = "") {
  const match = reference.trim().match(/^(.+?)\s+(\d+):(\d+)(?:[-–](\d+))?$/);
  if (!match) return null;
  const name = match[1].replace(/^Psalm$/i, "Psalms");
  const book = BIBLE_BOOKS.find((item) => item.name.toLowerCase() === name.toLowerCase());
  const chapter = Number(match[2]),
    start = Number(match[3]),
    end = Number(match[4] || match[3]);
  if (
    !book ||
    chapter < 1 ||
    chapter > book.chapters.length ||
    start < 1 ||
    end < start ||
    end > book.chapters[chapter - 1]
  )
    return null;
  return {
    book: book.name,
    chapter,
    start,
    end,
    reference: `${book.name} ${chapter}:${start}${end > start ? `-${end}` : ""}`,
  };
}

export function cleanPassage(html) {
  if (typeof DOMParser === "undefined") return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc
    .querySelectorAll("script,style,iframe,object,embed,form,input,button")
    .forEach((node) => node.remove());
  for (const number of doc.querySelectorAll("span.v, span[data-number]")) {
    if (!/^\d{1,3}$/.test(number.textContent.trim())) continue;
    const sup = doc.createElement("sup");
    sup.textContent = number.textContent.trim();
    number.replaceWith(sup);
  }
  for (const node of [...doc.body.querySelectorAll("*")]) {
    if (
      ![
        "P",
        "SPAN",
        "SUP",
        "EM",
        "STRONG",
        "B",
        "I",
        "BR",
        "H3",
        "H4",
        "BLOCKQUOTE",
        "SMALL",
      ].includes(node.tagName)
    )
      node.replaceWith(...node.childNodes);
    else for (const attribute of [...node.attributes]) node.removeAttribute(attribute.name);
  }
  return doc.body.innerHTML;
}

const IDS =
  "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(
    " ",
  );
export function passageId(reference) {
  const parsed = parsePassage(reference);
  if (!parsed) return "";
  const id = IDS[BIBLE_BOOKS.findIndex((book) => book.name === parsed.book)];
  const start = `${id}.${parsed.chapter}.${parsed.start}`;
  return parsed.end > parsed.start ? `${start}-${id}.${parsed.chapter}.${parsed.end}` : start;
}
