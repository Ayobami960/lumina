import { z } from "zod";
import { mediaLimit, mediaTypes } from "@/lib/media";

export const mediaRecordSchema = z.object({
    url: z.string().url(),
    pathname: z.string().min(1).max(300),
    name: z.string().trim().min(1).max(180),
    mime: z.string().refine((value) => value in mediaTypes, "Use an image, audio, or video file"),
    size: z.number().positive().max(mediaLimit)
});

export type MediaRecordInput = z.infer<typeof mediaRecordSchema>;