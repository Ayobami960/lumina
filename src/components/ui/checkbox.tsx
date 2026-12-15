
"use client";

import { cn } from "cn";
import {
  Checkbox as CheckboxPrimitive,
  composeRenderProps,
  type CheckboxProps,
} from "react-aria-components";
import { CheckIcon } from "lucide-react";

function Checkbox({
  className,
  children,
  ...props
}: CheckboxProps) {
  return (
    <CheckboxPrimitive
      data-slot="checkbox"
      className={cn(
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-transparent bg-input/90 transition-shadow outline-none",
        "group-has-disabled/field:opacity-50",
        "group-has-[:focus-visible]/field-label:ring-0",
        "after:absolute after:-inset-x-3 after:-inset-y-2",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30",
        "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
        "data-focus-visible:border-ring data-focus-visible:ring-3 data-focus-visible:ring-ring/30",
        "data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        "data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground",
        "data-selected:border-primary data-selected:bg-primary data-selected:text-primary-foreground",
        "dark:data-checked:bg-primary dark:data-selected:bg-primary",
        className,
      )}
      {...props}
    >
      {composeRenderProps(
        children,
        (renderChildren, { isSelected, isIndeterminate }) => (
          <>
            <span
              data-slot="checkbox-indicator"
              className="grid place-content-center text-current transition-none [&>svg]:size-3.5"
            >
              {(isSelected || isIndeterminate) && <CheckIcon />}
            </span>

            {renderChildren}
          </>
        ),
      )}
    </CheckboxPrimitive>
  );
}

export { Checkbox };
export type { CheckboxProps };
