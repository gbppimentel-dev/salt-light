import { celebrate } from "@/lib/celebrations";
import { moveViewport } from "@/lib/viewport";
import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { useEffect, useRef, useState } from "react";
import { Check, Lock, Package, Search, Shield, ShoppingBag, Sparkles, X, Zap } from "lucide-react";
import RpgIcon from "./RpgIcon";
import { ActionButton, EmptyChapter, StatusNote } from "@/components/ui/Atelier";
import { equipmentCatalog } from "@/lib/catalog";
import { getJobById, getLevelFromXP } from "@/lib/game-data";

export default function EquipmentGrid({
  character,
  onEquip,
  onBuy,
  spoilers = false,
  focusedItem,
}) {
  const [filter, setFilter] = useState("available"),
    [type, setType] = useState("all"),
    [search, setSearch] = useState(""),
    [confirm, setConfirm] = useState(null),
    [pending, setPending] = useState(null),
    [error, setError] = useState(""),
    [inspecting, setInspecting] = useState(null);
  const root = useRef(null);
  useEffect(() => {
    if (!focusedItem) return;
    setFilter("owned");
    setType("all");
    setSearch("");
    setInspecting(focusedItem.id);
    requestAnimationFrame(() => moveViewport(root.current, { extra: 82 }));
  }, [focusedItem]);
  useEffect(() => {
    if (confirm)
      requestAnimationFrame(() => {
        root.current
          ?.querySelector(
            `[data-item-id="${CSS.escape(confirm)}"] .cabinet-confirm .atelier-button`,
          )
          ?.focus({ preventScroll: true });
        moveViewport(
          root.current?.querySelector(`[data-item-id="${CSS.escape(confirm)}"] .cabinet-confirm`),
          { nearest: true, extra: 80 },
        );
      });
  }, [confirm]);
  function cancelPurchase() {
    const id = confirm;
    setConfirm(null);
    requestAnimationFrame(() =>
      root.current
        ?.querySelector(`[data-item-id="${CSS.escape(id)}"] [data-purchase]`)
        ?.focus({ preventScroll: true }),
    );
  }
  const catalog = equipmentCatalog(character, spoilers),
    equipped = character.equipped_items || [],
    owned = character.unlocked_items || [];
  const types = [...new Set(catalog.items.map((item) => item.type))];
  const visible = catalog.items.filter(
    (item) =>
      (filter !== "owned" || owned.includes(item.id) || equipped.includes(item.id)) &&
      (filter !== "equipped" || equipped.includes(item.id)) &&
      (type === "all" || item.type === type) &&
      `${item.name} ${item.passive || ""}`.toLowerCase().includes(search.toLowerCase()),
  );
  async function run(item, action, message) {
    if (pending) return;
    setPending(item.id);
    setError("");
    try {
      await action();
      setConfirm(null);
      celebrate({
        kind: "equipment",
        label: equipped.includes(item.id)
          ? "BACK IN YOUR PACK"
          : action
            ? "EQUIPMENT UPDATED"
            : "EQUIPMENT",
        art: item.icon,
        title: item.name,
        description: message,
      });
    } catch (failure) {
      setError(failure.message || "Could not save this change.");
    } finally {
      setPending(null);
    }
  }
  return (
    <section ref={root} className="equipment-cabinet" id="equipment">
      <div className="folio-heading">
        <div>
          <p className="atelier-eyebrow">Tools for the Road</p>
          <h2>Pack & Supply</h2>
        </div>
        <div className="resource-pair">
          <span>
            <Zap size={13} />
            <strong>{character.total_xp || 0}</strong> XP
          </span>
          <span>
            <Sparkles size={13} />
            <strong>{character.faith || 0}</strong> Faith
          </span>
        </div>
      </div>
      <div className="shop-welcome">
        <div className="shop-chest">
          <RpgIcon src="/rpg/v2/achievements/items_owned_10.png" size={70} />
        </div>
        <div>
          <span>YOUR ADVENTURE KIT</span>
          <strong>Good gear. Great possibilities.</strong>
          <p>
            {owned.length} collected · {equipped.length}/6 equipped
            {catalog.teaser.length > 0 ? ` · next finds at level ${catalog.nextLevel}` : ""}
          </p>
        </div>
        <div className="shop-slot-meter" aria-label={`${equipped.length} of six slots filled`}>
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} data-filled={i < equipped.length} />
          ))}
        </div>
      </div>
      <div className="cabinet-toolbar">
        <div className="folio-tabs" role="group" aria-label="Equipment filters">
          {[
            ["available", "Browse"],
            ["owned", "Your Collection"],
            ["equipped", "Equipped"],
          ].map(([id, label]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {id === "equipped" ? <Shield size={13} /> : <Package size={13} />} {label}
            </button>
          ))}
        </div>
        <ChoiceSelect
          aria-label="Equipment type"
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="all">Every Type</option>
          {types.map((kind) => (
            <option key={kind} value={kind}>
              {kind[0].toUpperCase() + kind.slice(1)}
            </option>
          ))}
        </ChoiceSelect>
        <div className="folio-search">
          <Search size={13} />
          <input
            aria-label="Search equipment"
            placeholder="Name or effect…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>
      <StatusNote error onDismiss={() => setError("")}>
        {error}
      </StatusNote>

      {inspecting &&
        (() => {
          const item = catalog.items.find((item) => item.id === inspecting);
          return (
            item && (
              <div key={item.id} className="item-inspection">
                <RpgIcon src={item.icon} size={90} />
                <div>
                  <span>
                    {item.type} · LEVEL {item.requiredLevel}
                  </span>
                  <h3>{item.name}</h3>
                  <p>{item.passive || "No passive bonus"}</p>
                  <small>
                    {equipped.includes(item.id)
                      ? "Equipped in your six-slot loadout"
                      : owned.includes(item.id)
                        ? "In your pack"
                        : "Available in the supply"}
                  </small>
                </div>
                <button aria-label="Close equipment inspection" onClick={() => setInspecting(null)}>
                  <X size={16} />
                </button>
              </div>
            )
          );
        })()}
      <div className="cabinet-grid">
        {visible.map((item) => {
          const wearing = equipped.includes(item.id),
            free = !item.xpCost && !item.faithCost,
            has = owned.includes(item.id) || wearing || free;
          const jobAllowed = !item.requiredJob || item.requiredJob.includes(character.current_job);
          const available = character.level >= item.requiredLevel && jobAllowed;
          const affordable =
            (character.total_xp || 0) >= item.xpCost && (character.faith || 0) >= item.faithCost;
          const teaser = !catalog.available.includes(item);
          const after = getLevelFromXP(Math.max(0, (character.total_xp || 0) - item.xpCost));
          return (
            <article
              key={item.id}
              className="cabinet-item"
              data-equipped={wearing}
              data-teaser={teaser}
              data-item-id={item.id}
              data-confirming={confirm === item.id || undefined}
            >
              <div className="cabinet-item-heading" inert={confirm === item.id ? "" : undefined}>
                <span>{item.type}</span>
                <span>
                  {wearing ? (
                    <>
                      <Check size={10} />
                      Equipped
                    </>
                  ) : has && available ? (
                    free && !owned.includes(item.id) ? (
                      "Free to Equip"
                    ) : (
                      "In Your Collection"
                    )
                  ) : (
                    `Level ${item.requiredLevel}`
                  )}
                </span>
              </div>
              <div className="cabinet-item-main" inert={confirm === item.id ? "" : undefined}>
                <button
                  className="cabinet-art"
                  aria-label={`Inspect ${item.name}`}
                  onClick={() => {
                    setInspecting(item.id);
                    requestAnimationFrame(() => moveViewport(root.current, { extra: 82 }));
                  }}
                >
                  <RpgIcon src={item.icon} size={77} />
                </button>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.passive || "A simple companion for the journey. No passive bonus."}</p>
                </div>
              </div>
              {item.requiredJob && (
                <p className="cabinet-job-requirement">
                  {item.requiredJob.map((id) => getJobById(id).name).join(" · ")}
                </p>
              )}
              <footer inert={confirm === item.id ? "" : undefined}>
                {wearing ? (
                  <ActionButton
                    className="quiet"
                    pending={pending === item.id}
                    disabled={Boolean(pending)}
                    onClick={() =>
                      run(item, () => onEquip(item.id), "Unequipped · safely back in your pack.")
                    }
                  >
                    Unequip
                  </ActionButton>
                ) : !available ? (
                  <span className="cabinet-locked">
                    <Lock size={12} />
                    {jobAllowed
                      ? `Unlocks at Level ${item.requiredLevel}`
                      : "Follow the required job"}
                  </span>
                ) : has ? (
                  <ActionButton
                    icon={Shield}
                    className="quiet"
                    pending={pending === item.id}
                    disabled={Boolean(pending) || equipped.length >= 6}
                    onClick={() =>
                      run(
                        item,
                        () => onEquip(item.id),
                        "Equipped · its passive bonus is now active.",
                      )
                    }
                  >
                    {equipped.length >= 6 ? "Six Slots Filled" : "Equip"}
                  </ActionButton>
                ) : (
                  <>
                    <div className="cabinet-price">
                      {item.xpCost > 0 && (
                        <span>
                          <Zap size={11} />
                          {item.xpCost} XP
                        </span>
                      )}
                      {item.faithCost > 0 && (
                        <span>
                          <Sparkles size={11} />
                          {item.faithCost} Faith
                        </span>
                      )}
                    </div>
                    <ActionButton
                      data-purchase
                      icon={ShoppingBag}
                      className="quiet"
                      disabled={!affordable || Boolean(pending)}
                      onClick={() => setConfirm(confirm === item.id ? null : item.id)}
                    >
                      {affordable ? "Acquire" : "Keep Growing"}
                    </ActionButton>
                  </>
                )}
              </footer>
              {confirm === item.id && (
                <div
                  className="cabinet-confirm"
                  role="group"
                  aria-label={`Purchase ${item.name}`}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && !pending) {
                      event.stopPropagation();
                      cancelPurchase();
                    }
                  }}
                >
                  <button
                    type="button"
                    aria-label="Cancel purchase"
                    disabled={Boolean(pending)}
                    onClick={cancelPurchase}
                  >
                    <X size={14} />
                  </button>
                  <div className="cabinet-confirm-heading">
                    <RpgIcon src={item.icon} size={42} />
                    <span>
                      <small>Bring It With You?</small>
                      <strong>{item.name}</strong>
                    </span>
                  </div>
                  <p>
                    Spend {item.xpCost ? `${item.xpCost} XP` : ""}
                    {item.xpCost && item.faithCost ? " and " : ""}
                    {item.faithCost ? `${item.faithCost} Faith` : ""}.{" "}
                    {item.xpCost > 0
                      ? `XP purchases reduce your total XP${after.level < character.level ? ` and your level to ${after.level}` : ""}.`
                      : "Your XP and level stay the same."}
                  </p>
                  {after.level < item.requiredLevel && item.xpCost > 0 && (
                    <p>
                      You’ll own this item, but must reach level {item.requiredLevel} again to equip
                      it.
                    </p>
                  )}
                  <ActionButton
                    icon={Check}
                    pending={pending === item.id}
                    disabled={Boolean(pending)}
                    onClick={() =>
                      run(
                        item,
                        () => onBuy({ itemId: item.id }),
                        `${item.name} is now in your collection.`,
                      )
                    }
                  >
                    Confirm Purchase
                  </ActionButton>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {!visible.length && (
        <EmptyChapter icon={Package} title="A Little Space in the Cabinet">
          Try another filter, or return when you’ve gathered a little more experience.
        </EmptyChapter>
      )}
      {!spoilers && catalog.teaser.length > 0 && (
        <p className="catalog-horizon">
          <Lock size={12} />A glimpse of what’s next. Later equipment stays hidden until you’re
          closer.
        </p>
      )}
    </section>
  );
}
