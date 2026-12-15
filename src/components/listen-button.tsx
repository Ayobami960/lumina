
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    AlertCircle,
    Pause,
    Play,
    Square,
    Volume2,
} from "lucide-react";

import { Button } from "./ui/button";
import {
    Dialog,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "./ui/dialog";
type SpeechState = "idle" | "playing" | "paused";

function chunks(text: string): string[] {
    const normalized = text.replace(/\s+/g, " ").trim();

    if (!normalized) return [];

    const sentences =
        normalized.match(/[^.!?]+(?:[.!?]+["')\]]*)?|[^.!?]+$/g) ??
        [normalized];

    const result: string[] = [];
    let current = "";

    for (const sentence of sentences) {
        const trimmed = sentence.trim();

        if (!trimmed) continue;

        if (
            current &&
            (current + " " + trimmed).length > 220
        ) {
            result.push(current);
            current = trimmed;
        } else {
            current = current
                ? `${current} ${trimmed}`
                : trimmed;
        }
    }

    if (current) result.push(current);

    return result;
}

export function ListenButton({
    text,
    minutes,
}: {
    text: string;
    minutes: number;
}) {
    const [supported, setSupported] = useState(false);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [state, setState] = useState<SpeechState>("idle");
    const [error, setError] = useState<string | null>(null);
    const [showVoiceWarning, setShowVoiceWarning] = useState(false);

    const queue = useRef<string[]>([]);
    const run = useRef(0);

    // Detect browser support and load available voices.
    const getVoices = useCallback(() => {
        if (!("speechSynthesis" in window)) return;

        const available = window.speechSynthesis.getVoices();

        setVoices(available);
    }, []);

    useEffect(() => {
        if (!("speechSynthesis" in window)) return;

        const synth = window.speechSynthesis;

        setSupported(true);

        getVoices();

        synth.addEventListener("voiceschanged", getVoices);

        // Retry because some browsers load voices asynchronously.
        const retry = window.setInterval(() => {
            const available = synth.getVoices();

            if (available.length > 0) {
                setVoices(available);
                window.clearInterval(retry);
            }
        }, 500);

        return () => {
            window.clearInterval(retry);

            synth.removeEventListener("voiceschanged", getVoices);

            run.current += 1;
            queue.current = [];

            synth.cancel();
        };
    }, [getVoices]);

    // Speak the next chunk in the queue.
    const speakNext = useCallback(
        (currentRun: number) => {
            if (currentRun !== run.current) return;

            const next = queue.current.shift();

            if (!next) {
                setState("idle");
                return;
            }

            const utterance = new SpeechSynthesisUtterance(next);

            // Prefer an English voice.
            const voice =
                voices.find((item) => item.lang === "en-US") ??
                voices.find((item) => item.lang.startsWith("en-")) ??
                voices.find((item) => item.default) ??
                voices[0];

            if (voice) {
                utterance.voice = voice;
                utterance.lang = voice.lang;
            } else {
                utterance.lang = "en-US";
            }

            utterance.rate = 1;
            utterance.pitch = 1;
            utterance.volume = 1;

            utterance.onend = () => {
                if (currentRun === run.current) {
                    speakNext(currentRun);
                }
            };

            utterance.onerror = (event) => {
                if (currentRun !== run.current) return;

                queue.current = [];
                setState("idle");

                if (
                    event.error !== "canceled" &&
                    event.error !== "interrupted"
                ) {
                    setError(`Speech error: ${event.error}`);
                }
            };

            window.speechSynthesis.speak(utterance);
        },
        [voices]
    );

    // Start reading the article.
    const start = useCallback(() => {
        const synth = window.speechSynthesis;

        if (!synth) return;

        const availableVoices = synth.getVoices();

        if (availableVoices.length === 0) {
            setShowVoiceWarning(true);
            return;
        }

        const content = chunks(text);

        if (!content.length) {
            setError("There is no article content to read.");
            return;
        }

        synth.cancel();

        run.current += 1;
        queue.current = content;

        setError(null);
        setState("playing");

        speakNext(run.current);
    }, [text, speakNext]);

    // Pause speech.
    const pause = useCallback(() => {
        window.speechSynthesis.pause();
        setState("paused");
    }, []);

    // Resume speech.
    const resume = useCallback(() => {
        window.speechSynthesis.resume();
        setState("playing");
    }, []);

    // Stop speech completely.
    const stop = useCallback(() => {
        run.current += 1;
        queue.current = [];

        window.speechSynthesis.cancel();

        setState("idle");
        setError(null);
    }, []);

    if (!supported) return null;

    return (
        <>
            <div className="flex flex-col gap-2">
                {/* Listening controls */}
                <div
                    className="flex items-center gap-2"
                    role="group"
                    aria-label="Article listening controls"
                >
                    <Button
                        type="button"
                        size="sm"
                        className="rounded-full gap-2"
                        onClick={() => {
                            if (state === "idle") {
                                start();
                            } else if (state === "playing") {
                                pause();
                            } else {
                                resume();
                            }
                        }}
                        isDisabled={!text.trim()}
                    >
                        {state === "playing" ? (
                            <Pause className="size-4" />
                        ) : (
                            <Play className="size-4" />
                        )}

                        {state === "playing"
                            ? "Pause"
                            : state === "paused"
                                ? "Resume"
                                : "Listen"}
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        className="rounded-full"
                        onClick={stop}
                        isDisabled={state === "idle"}
                        aria-label="Stop listening"
                    >
                        <Square className="size-4" />
                    </Button>

                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Volume2 className="size-3.5" />

                        {voices.length > 0
                            ? `${voices.length} voices available`
                            : "No voices detected"}
                    </span>
                </div>

                {/* Speech error */}
                {error && (
                    <p
                        role="alert"
                        className="text-xs text-destructive"
                    >
                        {error}
                    </p>
                )}
            </div>

            {/* Missing voice modal */}
           <Dialog
    isOpen={showVoiceWarning}
    onOpenChange={setShowVoiceWarning}
    isDismissable
    className="sm:max-w-[420px] rounded-2xl p-6"
>
    <DialogHeader className="items-center text-center gap-3">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
            <AlertCircle className="size-7" />
        </div>

        <DialogTitle className="text-lg font-semibold tracking-tight">
            Speech voices unavailable
        </DialogTitle>

        <DialogDescription className="text-sm leading-relaxed text-center">
            Your browser supports text-to-speech, but it hasn't
            provided any available voices. We cannot read this
            article aloud right now.
        </DialogDescription>
    </DialogHeader>

    <div className="mt-5 rounded-xl border bg-muted/40 p-4">
        <div className="flex items-start gap-3">
            <Volume2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

            <div className="space-y-1">
                <p className="text-sm font-medium">
                    How to fix this
                </p>

                <p className="text-xs leading-relaxed text-muted-foreground">
                    Install or enable a text-to-speech engine
                    on your device. Restart your browser and
                    try listening again.
                </p>
            </div>
        </div>
    </div>

    <Button
        type="button"
        className="mt-5 w-full rounded-xl"
        onClick={() => setShowVoiceWarning(false)}
    >
        Got it
    </Button>
</Dialog>
        </>
    );
}
