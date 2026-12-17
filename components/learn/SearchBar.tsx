import { Search, X } from "lucide-react";
import { useId, useRef } from "react";
import styled from "styled-components";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

/**
 * Article search as an underlined field (spec §7.7 input recipe): no box, a
 * hairline underneath, and a 2px rosewater bar that draws in from the left on
 * focus. Escape clears the query, or blurs the field when it is already empty.
 */
export function SearchBar({ value, onChange, placeholder = "search…" }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const handleClear = () => {
    onChange("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (value) {
        onChange("");
      } else {
        inputRef.current?.blur();
      }
    }
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: the <search> element isn't in older Safari/Firefox, so the landmark role stays on a div
    <Field role="search">
      <IconLabel htmlFor={inputId}>
        <Search size={17} aria-hidden />
      </IconLabel>

      <Input
        ref={inputRef}
        id={inputId}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search articles"
        autoComplete="off"
        spellCheck={false}
        onKeyDown={handleKeyDown}
      />

      {value && (
        <ClearButton onClick={handleClear} type="button" aria-label="Clear search">
          <X size={15} aria-hidden />
        </ClearButton>
      )}
    </Field>
  );
}

const Field = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(100%, 280px);
  border-bottom: 1px solid var(--hairline-strong);

  /* focus bar: 2px rosewater, drawn from the left */
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 2px;
    border-radius: 2px;
    background: var(--grad-rosewater);
    transform: scaleX(0);
    transform-origin: left center;
    transition: transform var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  &:focus-within::after {
    transform: scaleX(1);
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: opacity var(--dur-micro) linear;
      transform: none;
      opacity: 0;
    }

    &:focus-within::after {
      opacity: 1;
    }
  }

  @media (max-width: 640px) {
    width: 100%;
  }
`;

const IconLabel = styled.label`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--ink-faint);
  cursor: text;
  transition: color var(--dur-micro) var(--ease-silk);

  ${Field}:focus-within & {
    color: var(--rose);
  }
`;

const Input = styled.input`
  flex: 1;
  min-width: 0;
  padding: 10px 0;
  background: transparent;
  border: none;
  border-radius: 0;
  color: var(--ink);
  caret-color: var(--rose);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.4;
  appearance: none;

  /* the field's focus bar is the focus indicator */
  &:focus,
  &:focus-visible {
    outline: none;
  }

  &::placeholder {
    color: var(--ink-faint);
    opacity: 1;
  }

  &::-webkit-search-cancel-button,
  &::-webkit-search-decoration {
    appearance: none;
  }
`;

const ClearButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  margin-right: -6px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: none;
  color: var(--ink-faint);
  cursor: pointer;
  transition: color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
    }
  }
`;

export default SearchBar;
