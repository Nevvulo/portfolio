"use client";

import { useId, useState } from "react";
import styled, { keyframes } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";
import { Button } from "@/components/ui/Button";
import { glassRim } from "@/components/ui/glass-rim";

const PROJECT_OPTIONS = [
  { value: "ai-finish", label: "Finish an AI-built project" },
  { value: "website", label: "A website" },
  { value: "web-app", label: "A web app" },
  { value: "mobile-app", label: "A mobile app" },
  { value: "audit", label: "A code or security review" },
  { value: "other", label: "Something else" },
];

const BUDGET_OPTIONS = [
  { value: "under-5k", label: "under $5k" },
  { value: "5k-15k", label: "$5k–15k" },
  { value: "15k-50k", label: "$15k–50k" },
  { value: "50k-plus", label: "$50k+" },
  { value: "unsure", label: "not sure yet" },
];

export type ConsultancyFormSent = { name: string; email: string; description: string };

export type ConsultancyFormProps = {
  /** Sent along so the lead shows whether a call is already on the books */
  bookedCall?: boolean;
  /** When set, the parent owns the success state instead of the built-in card */
  onSent?: (details: ConsultancyFormSent) => void;
};

type SubmitState = "idle" | "sending" | "sent" | "error";

/**
 * Consultancy enquiry form (spec §7.7): a surface card of underline fields,
 * the project type and (optional) budget as radiogroups of glass chips and a
 * candy "send it" button. The honeypot is untouched.
 */
export function ConsultancyForm({ bookedCall = false, onSent }: ConsultancyFormProps = {}) {
  const [state, setState] = useState<SubmitState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const idPrefix = useId();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === "sending") return;

    const form = event.currentTarget;
    const data = new FormData(form);
    setState("sending");
    setErrorMessage(null);

    try {
      const res = await fetch("/api/consultancy/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          company: data.get("company"),
          projectType: data.get("projectType"),
          budget: data.get("budget"),
          description: data.get("description"),
          bookedCall,
          website: data.get("website"), // honeypot
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error ?? "Something went wrong. Please try again.");
      }
      setState("sent");
      form.reset();
      onSent?.({
        name: String(data.get("name") ?? "").trim(),
        email: String(data.get("email") ?? "").trim(),
        description: String(data.get("description") ?? "").trim(),
      });
    } catch (error) {
      setState("error");
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong.");
    }
  };

  if (state === "sent" && !onSent) {
    return (
      <SuccessCard>
        <Sparkle size={14} tone="rose" pop />
        <SuccessTitle>got it, thank you!</SuccessTitle>
        <SuccessNote>i'll be in touch within 2 business days</SuccessNote>
      </SuccessCard>
    );
  }

  return (
    <FormCard onSubmit={handleSubmit}>
      <FieldRow>
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-name`}>your name</FieldLabel>
          <Underline>
            <TextInput
              id={`${idPrefix}-name`}
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              placeholder="Your name"
              autoComplete="name"
            />
          </Underline>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-email`}>email</FieldLabel>
          <Underline>
            <TextInput
              id={`${idPrefix}-email`}
              name="email"
              type="email"
              required
              maxLength={254}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </Underline>
        </Field>
      </FieldRow>

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-company`}>
          company <Optional>(optional)</Optional>
        </FieldLabel>
        <Underline>
          <TextInput
            id={`${idPrefix}-company`}
            name="company"
            type="text"
            maxLength={120}
            placeholder="Where you work, if it's for a business"
            autoComplete="organization"
          />
        </Underline>
      </Field>

      <Field>
        <FieldLabel as="span" id={`${idPrefix}-type-label`}>
          what can i help with?
        </FieldLabel>
        <Chips role="radiogroup" aria-labelledby={`${idPrefix}-type-label`}>
          {PROJECT_OPTIONS.map((option) => (
            <Chip key={option.value}>
              <input
                className="visually-hidden"
                type="radio"
                name="projectType"
                value={option.value}
                required
              />
              <Sparkle size={9} tone="rose" />
              {option.label}
            </Chip>
          ))}
        </Chips>
      </Field>

      <Field>
        <FieldLabel as="span" id={`${idPrefix}-budget-label`}>
          rough budget <Optional>(optional)</Optional>
        </FieldLabel>
        <Chips role="radiogroup" aria-labelledby={`${idPrefix}-budget-label`}>
          {BUDGET_OPTIONS.map((option) => (
            <Chip key={option.value}>
              <input className="visually-hidden" type="radio" name="budget" value={option.value} />
              <Sparkle size={9} tone="rose" />
              {option.label}
            </Chip>
          ))}
        </Chips>
      </Field>

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-description`}>tell me about it</FieldLabel>
        <Underline>
          <TextArea
            id={`${idPrefix}-description`}
            name="description"
            required
            minLength={10}
            maxLength={5000}
            rows={5}
            placeholder="What are you building, where is it at, and what's in the way? Links to repos, prototypes or wireframes are perfect."
          />
        </Underline>
      </Field>

      {/* Honeypot — hidden from real users, bots fill it in */}
      <Honeypot aria-hidden="true">
        <label htmlFor={`${idPrefix}-website`}>Website</label>
        <input
          id={`${idPrefix}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </Honeypot>

      {errorMessage && <ErrorText role="alert">{errorMessage}</ErrorText>}

      <SubmitButton type="submit" variant="primary" disabled={state === "sending"}>
        {state === "sending" ? "sending…" : "send it"}
      </SubmitButton>
    </FormCard>
  );
}

const FormCard = styled.form`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 28px;
  width: 100%;
  text-align: left;
  padding: clamp(24px, 4vw, 40px);
  border-radius: var(--r-xl);
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
`;

const FieldRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 28px 24px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

const FieldLabel = styled.label`
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: 15px;
  font-weight: 400;
  line-height: 1.3;
  text-transform: lowercase;
  color: var(--ink-muted);
`;

const Optional = styled.span`
  font-family: var(--font-sans);
  font-style: normal;
  font-size: 12.5px;
  color: var(--ink-faint);
`;

/** Hairline field with a rosewater focus bar drawn in from the left */
const Underline = styled.div`
  position: relative;

  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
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
      transition: none;
    }
  }
`;

const fieldStyles = `
  display: block;
  width: 100%;
  margin: 0;
  padding: 10px 0;
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.5;
  color: var(--ink);
  caret-color: var(--rose);
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--hairline-strong);
  border-radius: 0;
  outline: none;

  &::placeholder {
    color: var(--ink-faint);
    opacity: 1;
  }
`;

const TextInput = styled.input`
  ${fieldStyles}
`;

/* No resize grip: the field grows with what's typed (where supported) */
const TextArea = styled.textarea`
  ${fieldStyles}
  min-height: 128px;
  max-height: 360px;
  resize: none;
  field-sizing: content;
`;

const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 6px;
`;

const sparklePop = keyframes`
  from {
    scale: 0;
    rotate: -30deg;
  }
  to {
    scale: 1;
    rotate: 0deg;
  }
`;

const Chip = styled.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border-radius: var(--r-pill);
  /* the ghost-pill glass: faint fill, transparent 1px box, top-lit rim */
  background: var(--ghost-fill);
  border: 1px solid transparent;
  box-shadow: var(--ghost-shadow);
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.005em;
  line-height: 1;
  text-transform: lowercase;
  color: var(--ink-muted);
  cursor: pointer;
  user-select: none;
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-micro) var(--ease-silk);

  &::after {
    ${glassRim}
    opacity: 0.85;
    transition: opacity var(--dur-micro) var(--ease-silk);
  }

  /* the leading sparkle only appears on the checked chip */
  [data-sparkle] {
    display: none;
  }

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
    }

    &:hover::after {
      opacity: 1;
    }
  }

  /* checked: the rose fill and edge take over from the glass rim */
  &:has(input:checked) {
    color: var(--ink);
    background: color-mix(in srgb, var(--rose-fill) 14%, transparent);
    border-color: var(--rose);
  }

  &:has(input:checked)::after {
    opacity: 0;
  }

  &:has(input:checked) [data-sparkle] {
    display: inline-block;
    animation: ${sparklePop} var(--dur-petal) var(--ease-petal) both;
  }

  /* the radio itself is visually hidden, so the chip carries the focus ring */
  &:has(input:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 3px;
  }

  &:active {
    transform: scale(0.96);
    transition-duration: var(--dur-press);
  }

  @media (prefers-reduced-motion: reduce) {
    &:has(input:checked) [data-sparkle] {
      animation: none;
    }

    &:active {
      transform: none;
    }
  }

  @media (forced-colors: active) {
    border-color: ButtonText;
  }
`;

const Honeypot = styled.div`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
`;

const ErrorText = styled.p`
  margin: -8px 0 0;
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.45;
  color: var(--rose);
`;

const SubmitButton = styled(Button)`
  align-self: flex-start;

  @media (max-width: 599px) {
    align-self: stretch;
    width: 100%;
  }
`;

/* <output> is a polite live region (implicit role="status") */
const SuccessCard = styled.output`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: clamp(32px, 5vw, 56px) clamp(24px, 4vw, 40px);
  border-radius: var(--r-xl);
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
`;

const SuccessTitle = styled.h3`
  margin: 4px 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-size: 32px;
  font-weight: 380;
  letter-spacing: -0.02em;
  line-height: 1.1;
  color: var(--ink);
`;

const SuccessNote = styled.p`
  margin: 0;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 17px;
  font-weight: 450;
  line-height: 1.3;
  color: var(--rose);
  rotate: -2deg;
`;
