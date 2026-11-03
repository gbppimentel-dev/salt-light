import { Children, forwardRef, isValidElement } from "react";
import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import "@/styles/choice-select.css";

const EMPTY = "__empty_choice__";
const ChoiceSelect = forwardRef(function ChoiceSelect(
  {
    children,
    options,
    value,
    onChange,
    disabled,
    className = "",
    placeholder = "Choose",
    name,
    id,
    ...props
  },
  ref,
) {
  const entries =
    options ||
    Children.toArray(children)
      .filter(isValidElement)
      .map((child) => ({
        value: String(child.props.value ?? child.props.children),
        label: child.props.children,
        disabled: child.props.disabled,
        description: child.props["data-description"],
      }));
  return (
    <Select.Root
      name={name}
      value={String(value ?? "") || EMPTY}
      disabled={disabled}
      onValueChange={(next) => {
        // Ignore hidden native-select changes when dependent options are rebuilt.
        if (!entries.some((entry) => (String(entry.value) || EMPTY) === next)) return;
        onChange?.({ target: { value: next === EMPTY ? "" : next } });
      }}
    >
      <Select.Trigger ref={ref} id={id} {...props} className={`choice-select-trigger ${className}`}>
        <Select.Value placeholder={placeholder} />
        <Select.Icon>
          <ChevronDown size={14} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          data-choice-menu
          className="choice-select-menu"
          position="popper"
          sideOffset={7}
          collisionPadding={12}
        >
          <Select.Viewport className="choice-select-options">
            {entries.map((entry) => (
              <Select.Item
                className="choice-select-option"
                data-choice-value={String(entry.value)}
                key={String(entry.value)}
                value={String(entry.value) || EMPTY}
                disabled={entry.disabled}
              >
                <span className="choice-select-check">
                  <Select.ItemIndicator>
                    <Check size={12} />
                  </Select.ItemIndicator>
                </span>
                <div>
                  <Select.ItemText>{entry.label}</Select.ItemText>
                  {entry.description && <small>{entry.description}</small>}
                </div>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
});
export default ChoiceSelect;
