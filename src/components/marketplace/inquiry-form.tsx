"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea, Select } from "@/components/ui/field";
import { GENRES } from "@/lib/types";

export function InquiryForm({
  studioSlug,
  studioName,
  defaultGenre,
}: {
  studioSlug: string;
  studioName: string;
  defaultGenre?: string;
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState<string>("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setStatus("sending");
    setMessage("");

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studioSlug,
          name: data.get("name"),
          email: data.get("email"),
          phone: data.get("phone"),
          genre: data.get("genre"),
          eventDate: data.get("eventDate") || null,
          eventCity: data.get("eventCity") || null,
          venue: data.get("venue") || null,
          budgetMin: data.get("budgetMin") ? Number(data.get("budgetMin")) : null,
          budgetMax: data.get("budgetMax") ? Number(data.get("budgetMax")) : null,
          message: data.get("message"),
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setStatus("error");
        setMessage(payload.error || "Something went wrong. Please try again.");
        return;
      }

      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
      setMessage("Network error — please try again.");
    }
  }

  if (status === "sent") {
    return (
      <div className="rounded-2xl border border-sage/40 bg-sage-soft p-6 text-sm text-sage">
        <p className="font-display text-2xl">Inquiry sent</p>
        <p className="mt-2 leading-relaxed">
          {studioName} has received your message and typically replies within a
          few hours. You will hear from them by email.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 text-xs font-medium underline underline-offset-4"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Your name">
        <Input name="name" required placeholder="Naina Kapoor" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email">
          <Input name="email" type="email" required placeholder="you@example.com" />
        </Field>
        <Field label="Phone / WhatsApp">
          <Input name="phone" required placeholder="+91 98765 43210" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="What do you need?">
          <Select name="genre" defaultValue={defaultGenre || "wedding"}>
            {GENRES.map((genre) => (
              <option key={genre.value} value={genre.value}>
                {genre.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Event date">
          <Input name="eventDate" type="date" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="City / venue">
          <Input name="eventCity" placeholder="Udaipur" />
        </Field>
        <Field label="Budget (₹)">
          <Input name="budgetMax" type="number" min={0} placeholder="250000" />
        </Field>
      </div>
      <Field label="Tell them about your plans">
        <Textarea
          name="message"
          required
          placeholder="We are planning a three-day wedding and love your documentary approach…"
        />
      </Field>

      {status === "error" ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="clay"
        size="lg"
        className="w-full"
        disabled={status === "sending"}
      >
        {status === "sending" ? "Sending…" : "Send inquiry"}
      </Button>
      <p className="text-center text-xs text-muted">
        Your message goes straight to the studio inbox. No spam, ever.
      </p>
    </form>
  );
}
