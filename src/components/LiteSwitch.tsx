import { useId } from "react";

interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean | undefined;
  id?: string | undefined;
  className?: string | undefined;
}

export function LiteSwitch({ label, checked, onChange, disabled = false, id, className = "" }: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <label htmlFor={inputId} className={`lite-switch ${className}`.trim()}>
      <input
        id={inputId}
        type="checkbox"
        role="switch"
        aria-checked={checked}
        checked={checked}
        disabled={disabled}
        onChange={event => onChange(event.target.checked)}
        className="lite-switch-input"
      />
      <span className="lite-switch-track" aria-hidden="true">
        <span className="lite-switch-thumb" />
      </span>
      <span className="lite-switch-label">{label}</span>
    </label>
  );
}
