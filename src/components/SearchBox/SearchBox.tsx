import type { ChangeEvent } from "react";
import css from "./SearchBox.module.css";

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
}

export default function SearchBox({ value, onChange }: SearchBoxProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    onChange(event.target.value);
  }

  return (
    <input
      className={css.input}
      type="text"
      aria-label="Search notes"
      placeholder="Search notes"
      maxLength={200}
      value={value}
      onChange={handleChange}
    />
  );
}
