
"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Checkbox } from "@/components/ui/checkbox";
import { setNewsletter } from "@/lib/actions";

type NewsletterToggleProps = {
  subscribed: boolean;
};

export function NewsletterToggle({
  subscribed,
}: NewsletterToggleProps) {
  const [on, setOn] = useState(subscribed);
  const [pending, startTransition] = useTransition();

  function toggle(next: boolean) {
    const previous = on;

    setOn(next);

    startTransition(async () => {
      try {
        const result = await setNewsletter(next);

        if (!result.ok) {
          setOn(previous);
          toast.error(result.error);
          return;
        }

        toast.success(
          next
            ? "You will get the weekly email."
            : "Weekly email turned off.",
        );
      } catch {
        setOn(previous);
        toast.error("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <label className="flex cursor-pointer items-start gap-3">
      <Checkbox
        className="mt-0.5"
        isSelected={on}
        isDisabled={pending}
        onChange={toggle}
      />

      <span>
        <span className="block text-sm font-medium text-foreground">
          Weekly email
        </span>

        <span className="block text-sm text-muted-foreground">
          The five most-read stories of the week, once a week.
          Unsubscribe anytime.
        </span>
      </span>
    </label>
  );
}
