"use client";

import { useActionState, useState } from "react";
import { GENRES } from "@/lib/types";
import { cn } from "@/lib/utils";
import { createStudioAction, type OnboardingState } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";

export function OnboardingForm({ ownerName }: { ownerName?: string }) {
  const [state, formAction, pending] = useActionState<OnboardingState, FormData>(
    createStudioAction,
    {},
  );
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);

  const toggleGenre = (value: string) => {
    setSelectedGenres((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-10 px-6 py-16">
      <div className="space-y-3">
        <Badge tone="clay">Step 1 of 2</Badge>
        <h1 className="font-display text-4xl leading-tight">
          Set up your studio, {ownerName?.split(" ")[0] || "photographer"}
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-muted">
          This becomes your marketplace listing and your website. You can change
          everything later — the goal right now is a profile couples can find.
        </p>
      </div>

      <form action={formAction} className="space-y-8">
        <div className="paper-card rounded-2xl p-6 space-y-6">
          <h2 className="font-display text-2xl">The basics</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Studio name"
              error={state.fieldErrors?.name}
              hint="How couples will see you on the marketplace."
            >
              <Input name="name" required placeholder="Aarohi Sen" />
            </Field>
            <Field label="Tagline" error={state.fieldErrors?.tagline}>
              <Input
                name="tagline"
                placeholder="Quiet, cinematic wedding stories"
                maxLength={140}
              />
            </Field>
            <Field label="Base city" error={state.fieldErrors?.city}>
              <Input name="city" required placeholder="Mumbai" />
            </Field>
            <Field label="State">
              <Input name="state" placeholder="Maharashtra" />
            </Field>
            <Field label="Years photographing">
              <Input
                name="yearsExperience"
                type="number"
                min={0}
                max={60}
                defaultValue={0}
              />
            </Field>
            <Field label="People on your team">
              <Input
                name="teamSize"
                type="number"
                min={1}
                max={50}
                defaultValue={1}
              />
            </Field>
          </div>
        </div>

        <div className="paper-card rounded-2xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-2xl">What you shoot</h2>
            <p className="mt-1 text-sm text-muted">
              Pick every genre you genuinely deliver — couples filter by these.
            </p>
          </div>
          {state.fieldErrors?.genres ? (
            <p className="text-xs text-red-700">{state.fieldErrors.genres}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {GENRES.map((genre) => {
              const selected = selectedGenres.includes(genre.value);
              return (
                <button
                  key={genre.value}
                  type="button"
                  onClick={() => toggleGenre(genre.value)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition",
                    selected
                      ? "border-clay bg-clay text-white"
                      : "border-line bg-white/70 text-ink-soft hover:border-clay/60",
                  )}
                >
                  {genre.label}
                </button>
              );
            })}
          </div>
          {selectedGenres.length > 0 ? (
            <input
              type="hidden"
              name="genres"
              value={selectedGenres.join(",")}
              readOnly
            />
          ) : null}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Service areas"
              hint="Comma separated — cities you travel to."
            >
              <Input name="serviceAreas" placeholder="Mumbai, Pune, Udaipur" />
            </Field>
            <Field label="Languages" hint="Comma separated.">
              <Input name="languages" placeholder="English, Hindi" />
            </Field>
          </div>
        </div>

        <div className="paper-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-2xl">Your story</h2>
          <Field
            label="About your work"
            error={state.fieldErrors?.bio}
            hint="Two or three sentences in your own voice."
          >
            <Textarea
              name="bio"
              required
              placeholder="I photograph weddings the way they actually feel — the lull before the ceremony, a grandmother's hands, the last song of the night…"
            />
          </Field>
        </div>

        {state.error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}

        <div className="flex items-center justify-between">
          <p className="text-xs text-muted">
            Your listing goes live after a quick verification review.
          </p>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Creating studio…" : "Create my studio"}
          </Button>
        </div>
      </form>
    </div>
  );
}
