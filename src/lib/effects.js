const number = (text, fallback = 1) => Number(text?.match(/\d+/)?.[0] || fallback);

export function parsePassive(text = "", source = "Bonus") {
  if (!text) return [];
  const normalized = text
    .replace(/[−–]/g, "-")
    .replace(/skill\s*points?/gi, "SP")
    .replace(/(\+\d+%)\s+all\s+XP/gi, "$1 XP from everything");
  const effects = [];
  if (/all bonuses doubled/i.test(text)) effects.push({ kind: "amplify", amount: 2, source });
  if (/streak protection|prevents streak|streak break penalty|bridges one missed/i.test(text))
    effects.push({ kind: "protection", amount: 1, source });
  if (/skills cost/i.test(text)) effects.push({ kind: "discount", amount: number(text), source });
  const restore = text.match(/restore\s+(\d+)\s*XP/i);
  if (restore)
    return [...effects, { kind: "xp", amount: Number(restore[1]), scope: ["return"], source }];
  const matches = [...normalized.matchAll(/\+(\d+)(%)?\s*(XP|Faith|SP)\b([^+]*)/gi)];
  for (const match of matches) {
    const kind = match[3].toLowerCase();
    const tail = match[4].toLowerCase();
    const context = /[a-z]/i.test(tail.replace(/[,/&]/g, ""))
      ? tail
      : match[2]
        ? "everything"
        : normalized.toLowerCase();
    const cadence = context.match(/(?:per|every)\s+(\d+)\s*(?:completed\s*)?goals?/);
    const levels = context.match(/per\s+(\d+)\s*levels?/);
    let scope = [];
    if (/level[- ]?up|per\s+(?:\d+\s+)?level/.test(context)) scope = ["level"];
    else if (cadence || /per goal completed/.test(context)) scope = ["goal-count"];
    else if (/\/week|per week/.test(context)) scope = ["week"];
    else if (/streak\s*day/.test(context)) scope = ["streak"];
    else if (/devotion/.test(context)) scope = ["devotion"];
    else if (/everything/.test(context)) scope = ["all"];
    else if (/all|every.*goal|any.*goal|on time/.test(context)) scope = ["goal"];
    else {
      if (/daily/.test(context)) scope.push("daily");
      if (/weekly/.test(context)) scope.push("weekly");
      if (/long[- ]?term|elite/.test(context)) scope.push("long_term");
      if (/boss/.test(context)) scope.push("boss_fight");
    }
    if (!scope.length)
      scope = [match[2] ? "all" : /devotion/i.test(normalized) ? "devotion" : "goal"];
    effects.push({
      kind,
      source,
      amount: Number(match[1]),
      percent: Boolean(match[2]),
      scope,
      every: cadence ? Number(cadence[1]) : levels ? Number(levels[1]) : 1,
      onTime: /on time/.test(context),
    });
  }
  return effects;
}

export function calculateEffects(base, kind, scope, effects, meta = {}) {
  const amplification = effects.some((effect) => effect.kind === "amplify") ? 2 : 1;
  let flat = 0;
  let percent = 0;
  const modifiers = [];
  for (const effect of effects) {
    if (effect.kind !== kind || (effect.onTime && meta.isOnTime === false)) continue;
    const applies =
      effect.scope.includes(scope) ||
      effect.scope.includes("all") ||
      (scope !== "devotion" && effect.scope.includes("goal")) ||
      (scope === "devotion" && effect.scope.includes("streak")) ||
      (scope === "devotion" && meta.streakBroken && effect.scope.includes("return"));
    if (!applies) continue;
    const count = effect.scope.includes("streak") ? Math.max(1, meta.streakDay || 1) : 1;
    const amount = effect.amount * count * amplification;
    if (effect.percent) percent += amount;
    else flat += amount;
    modifiers.push(
      `+${amount}${effect.percent ? "%" : ""} ${kind === "faith" ? "Faith" : kind.toUpperCase()} (${effect.source})`,
    );
  }
  return { total: Math.round((base + flat) * (1 + percent / 100)), modifiers };
}

export function progressionEffectTerms(
  effects,
  before,
  after,
  { goalsBefore = 0, goalsAfter = 0, weeklyFirst = false } = {},
) {
  const amplification = effects.some((effect) => effect.kind === "amplify") ? 2 : 1;
  return effects
    .filter((effect) => effect.kind === "sp")
    .flatMap((effect) => {
      const count = effect.scope.includes("level")
        ? Math.floor(after / effect.every) - Math.floor(before / effect.every)
        : effect.scope.includes("goal-count")
          ? Math.floor(goalsAfter / effect.every) - Math.floor(goalsBefore / effect.every)
          : effect.scope.includes("week") && weeklyFirst
            ? 1
            : 0;
      const amount = Math.max(0, count) * effect.amount * amplification;
      return amount
        ? [{ source: effect.source, amount, text: `+${amount} SP (${effect.source})` }]
        : [];
    });
}

export function progressionEffects(...args) {
  return progressionEffectTerms(...args).reduce((sum, term) => sum + term.amount, 0);
}
