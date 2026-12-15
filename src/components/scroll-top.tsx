"use client";

import { useLayoutEffect } from "react";

export function ScrollToTop({ token }: { token: string}) {
    useLayoutEffect(() => {
        const go = () => window.scrollTo(0, 0);
        go();
        const frame = requestAnimationFrame(go);
        return () => cancelAnimationFrame(frame);
    },[token]);
    return null;
}