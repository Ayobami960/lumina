"use client";

import { useEffect} from "react";
import { recordView } from "@/lib/actions";


export function ViewBeacon({ slug }: { slug: string }) {
    useEffect(() => {
        void recordView(slug);
    }, [slug]);
    return null;
}