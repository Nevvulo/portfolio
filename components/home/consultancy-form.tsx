"use client";

import { useState } from "react";
import styled from "styled-components";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

const PROJECT_OPTIONS = [
  { value: "website", label: "A website" },
  { value: "web-app", label: "A web app" },
  { value: "mobile-app", label: "A mobile app" },
  { value: "discord-bot", label: "A Discord bot" },
  { value: "game", label: "A game" },
  { value: "other", label: "Something else" },
];

type SubmitState = "idle" | "sending" | "sent" | "error";

export function ConsultancyForm() {
  const [state, setState] = useState<SubmitState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
          projectType: data.get("projectType"),
          description: data.get("description"),
          website: data.get("website"), // honeypot
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error ?? "Something went wrong — please try again.");
      }
      setState("sent");
      form.reset();
    } catch (error) {
      setState("error");
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong.");
    }
  };

  if (state === "sent") {
    return (
      <SuccessCard>
        <SuccessTitle>Got it — thanks!</SuccessTitle>
        <SuccessText>
          I'll look over your idea and get back to you with a quote within a few days.
        </SuccessText>
      </SuccessCard>
    );
  }

  return (
    <FormCard onSubmit={handleSubmit}>
      <FieldRow>
        <Field>
          <FieldLabel htmlFor="consultancy-name">Name</FieldLabel>
          <TextInput
            id="consultancy-name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={120}
            placeholder="Your name"
            autoComplete="name"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="consultancy-email">Email</FieldLabel>
          <TextInput
            id="consultancy-email"
            name="email"
            type="email"
            required
            maxLength={254}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </Field>
      </FieldRow>

      <Field>
        <FieldLabel htmlFor="consultancy-type">What would you like to build?</FieldLabel>
        <SelectInput id="consultancy-type" name="projectType" required defaultValue="">
          <option value="" disabled>
            Pick one…
          </option>
          {PROJECT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectInput>
      </Field>

      <Field>
        <FieldLabel htmlFor="consultancy-description">Your idea</FieldLabel>
        <TextArea
          id="consultancy-description"
          name="description"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
          placeholder="What are you dreaming up? Rough ideas and wireframe links are perfect."
        />
      </Field>

      {/* Honeypot — hidden from real users, bots fill it in */}
      <Honeypot aria-hidden="true">
        <label htmlFor="consultancy-website">Website</label>
        <input id="consultancy-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </Honeypot>

      {errorMessage && <ErrorText role="alert">{errorMessage}</ErrorText>}

      <SubmitButton type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send your idea →"}
      </SubmitButton>
    </FormCard>
  );
}

const glassBackground = (props: { theme: { background: string } }) =>
  props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.04)" : "rgba(255, 255, 255, 0.05)";

const glassBorder = (props: { theme: { background: string } }) =>
  props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.1)" : "rgba(255, 255, 255, 0.09)";

const FormCard = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  width: 100%;
  text-align: left;
  padding: 1.75rem;
  border-radius: 20px;
  background: ${glassBackground};
  border: 1px solid ${glassBorder};
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);

  @media (max-width: 600px) {
    padding: 1.25rem;
  }
`;

const FieldRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.1rem;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
`;

const FieldLabel = styled.label`
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: ${(props) => props.theme.contrast}60;
`;

const inputStyles = `
  width: 100%;
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  padding: 0.7rem 0.9rem;
  border-radius: 10px;
  outline: none;
  transition: border-color 0.3s ${EASE}, background 0.3s ${EASE};
`;

const TextInput = styled.input`
  ${inputStyles}
  color: ${(props) => props.theme.contrast};
  background: ${(props) =>
    props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.03)" : "rgba(255, 255, 255, 0.04)"};
  border: 1px solid ${glassBorder};

  &::placeholder {
    color: ${(props) => props.theme.contrast}35;
  }

  &:focus {
    border-color: rgba(144, 116, 242, 0.55);
    background: rgba(144, 116, 242, 0.06);
  }
`;

const SelectInput = styled.select`
  ${inputStyles}
  color: ${(props) => props.theme.contrast};
  background: ${(props) =>
    props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.03)" : "rgba(255, 255, 255, 0.04)"};
  border: 1px solid ${glassBorder};
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239074f2' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.9rem center;
  cursor: pointer;

  &:focus {
    border-color: rgba(144, 116, 242, 0.55);
  }

  option {
    background: ${(props) => (props.theme.background === "#fff" ? "#fff" : "#16121f")};
    color: ${(props) => props.theme.contrast};
  }
`;

const TextArea = styled.textarea`
  ${inputStyles}
  color: ${(props) => props.theme.contrast};
  background: ${(props) =>
    props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.03)" : "rgba(255, 255, 255, 0.04)"};
  border: 1px solid ${glassBorder};
  resize: vertical;
  min-height: 110px;

  &::placeholder {
    color: ${(props) => props.theme.contrast}35;
  }

  &:focus {
    border-color: rgba(144, 116, 242, 0.55);
    background: rgba(144, 116, 242, 0.06);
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
  font-family: var(--font-sans);
  font-size: 0.875rem;
  color: #f87171;
  margin: 0;
`;

const SubmitButton = styled.button`
  align-self: flex-start;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: #fff;
  padding: 0.8rem 1.6rem;
  border-radius: 999px;
  border: 1px solid rgba(144, 116, 242, 0.5);
  background: linear-gradient(135deg, rgba(144, 116, 242, 0.9), rgba(99, 102, 241, 0.9));
  cursor: pointer;
  transition: transform 0.3s ${EASE}, box-shadow 0.3s ${EASE}, opacity 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 8px 24px rgba(144, 116, 242, 0.35);
  }

  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const SuccessCard = styled.div`
  width: 100%;
  padding: 2.5rem 1.75rem;
  border-radius: 20px;
  text-align: center;
  background: rgba(16, 185, 129, 0.07);
  border: 1px solid rgba(16, 185, 129, 0.3);
`;

const SuccessTitle = styled.h3`
  font-family: var(--font-sans);
  font-size: 1.25rem;
  font-weight: 700;
  color: ${(props) => props.theme.contrast};
  margin: 0 0 0.4rem 0;
`;

const SuccessText = styled.p`
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  color: ${(props) => props.theme.contrast}75;
  margin: 0;
`;
