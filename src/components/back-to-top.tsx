"use client";


export function BackToTop() {
    return (
        <button
        type="button"
        className="underline decoration-border underline-offset-4 transition
        hover:text-foreground"
        onClick={() => {
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth"});
        }}
        >
            Back to top
        </button>
    );
}