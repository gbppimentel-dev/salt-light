import { moveViewport } from "@/lib/viewport";
import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Heart, Leaf, Pencil, Plus, Trash2, X } from "lucide-react";
import { ActionButton, StatusNote } from "@/components/ui/Atelier";
import { DEFAULT_PRESETS, GOAL_SCOPES } from "@/lib/planner";

export default function QuickPresets({ userId, onAdd, pending }) {
  const editor = useRef(null);
  const key = `salt-light-presets-${userId}`;
  const [presets, setPresets] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return Array.isArray(saved) ? saved : DEFAULT_PRESETS;
    } catch {
      return DEFAULT_PRESETS;
    }
  });
  const [editing, setEditing] = useState(null),
    [error, setError] = useState("");
  const [title, setTitle] = useState(""),
    [description, setDescription] = useState(""),
    [scope, setScope] = useState("daily");
  useEffect(() => {
    if (!editing) return;
    const frame = requestAnimationFrame(() => {
      moveViewport(editor.current, { nearest: true });
      editor.current?.querySelector("input")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [editing]);
  function store(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setPresets(next);
      setEditing(null);
    } catch {
      setError("Your browser couldn’t save this preset. Free up storage and try again.");
    }
  }
  function edit(preset) {
    setEditing(preset.id);
    setTitle(preset.title);
    setDescription(preset.description || "");
    setScope(preset.timeframe);
  }
  return (
    <aside className="quick-preset-studio">
      <div className="folio-heading">
        <div>
          <p className="atelier-eyebrow">Little Beginnings</p>
          <h2>Quick Add</h2>
        </div>
        <button
          aria-label="Create a quick-add preset"
          onClick={() => edit({ id: "new", title: "", description: "", timeframe: "daily" })}
        >
          <Plus size={18} />
        </button>
      </div>
      <p className="preset-intro">Your familiar next steps, ready when you are.</p>
      <div className="preset-list">
        {presets.map((preset, index) => {
          const Icon = [BookOpen, Leaf, Heart][index % 3];
          return (
            <div key={preset.id} className="preset-item">
              <button
                className="preset-add"
                disabled={pending}
                onClick={() => onAdd(preset)}
                aria-label={`Add ${preset.title}`}
              >
                <span>
                  <Icon size={17} />
                </span>
                <div>
                  <strong>{preset.title}</strong>
                  <small>
                    {GOAL_SCOPES.find((item) => item.id === preset.timeframe)?.label} · Add for
                    Today
                  </small>
                </div>
                <Plus size={14} />
              </button>
              <div className="preset-tools">
                <button aria-label={`Edit preset ${preset.title}`} onClick={() => edit(preset)}>
                  <Pencil size={12} />
                </button>
                <button
                  aria-label={`Delete preset ${preset.title}`}
                  onClick={() => store(presets.filter((item) => item.id !== preset.id))}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {editing && (
        <form
          ref={editor}
          noValidate
          className="preset-editor"
          onSubmit={(event) => {
            event.preventDefault();
            if (!title.trim()) return;
            const record = {
              id: editing === "new" ? crypto.randomUUID() : editing,
              title: title.trim(),
              description: description.trim(),
              timeframe: scope,
            };
            store(
              editing === "new"
                ? [...presets, record]
                : presets.map((item) => (item.id === editing ? record : item)),
            );
          }}
        >
          <div>
            <strong>{editing === "new" ? "Create a Preset" : "Edit Preset"}</strong>
            <button type="button" aria-label="Cancel preset edit" onClick={() => setEditing(null)}>
              <X size={14} />
            </button>
          </div>
          <label className="folio-field">
            Name
            <input
              aria-label="Preset name"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
              required
            />
          </label>
          <label className="folio-field">
            Details
            <textarea
              aria-label="Preset details"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
            />
          </label>
          <label className="folio-field">
            Type
            <ChoiceSelect
              aria-label="Preset type"
              value={scope}
              onChange={(event) => setScope(event.target.value)}
            >
              {GOAL_SCOPES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </ChoiceSelect>
          </label>
          <ActionButton type="submit" icon={Check} disabled={!title.trim()}>
            Save Preset
          </ActionButton>
        </form>
      )}
      <StatusNote error>{error}</StatusNote>
      <p className="preset-footnote">
        Presets stay in this browser for your account. Adding one creates a regular goal you can
        edit.
      </p>
    </aside>
  );
}
