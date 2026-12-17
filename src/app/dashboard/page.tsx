import { format } from "date-fns";
import { Fingerprint } from "lucide-react";
import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { deskPanel } from "@/components/desk-panel";
import { PageSkeleton } from "@/components/page-skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { requireRole } from "@/lib/auth-guards";
import { monthChange, monthCounts } from "@/lib/logic";
import { getAttempts, getBookmarks, getHistory } from "@/lib/queries";
import { cn } from "cn";


const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];


export default function DeskPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <DeskHome />
        </Suspense>
    );
}

async function DeskHome() {
    const user = await requireRole(["USER"]);
    const [saved, history, attempts] = await Promise.all([getBookmarks(user.id), getHistory(user.id), getAttempts(user.id)]);
    const now = new Date();
    const year = now.getFullYear();
    const readDates = history.map((item) => new Date(item.readAt));
    const savedDates = saved.map((item) => new Date(item.savedAt));
    const openedCounts = monthCounts(readDates, year);
    const savedCounts = monthCounts(savedDates, year);
    const openedThisYear = openedCounts.reduce((sum, count) => sum + count, 0);
    const latest = attempts[0];
    const score = latest ? Math.round((latest.score / Math.max(latest.total, 1)) * 100) : 0;
    const opened = history.length;
    const kept = saved.length;
    const quizzed = attempts.length;
    const openedThisMonth = openedCounts[now.getMonth()] ?? 0;
    const keptShare = opened === 0 ? 0 : Math.round((kept / opened) * 100);
    const notice = history[0];
    const rise = "notion-safe:animate-[desk-rise_0.55s_ease-out]";
    const openedDelta = monthChange(readDates, now);
    const savedDelta = monthChange(savedDates, now);

    return (
        <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Metric
                    className={rise}
                    label="Opened this month"
                    value={String(openedThisMonth)}
                    chart={<Bars values={openedCounts.slice(now.getMonth() - 6 < 0 ? 0 : now.getMonth() - 6, now.getMonth() + 1)} />}
                />
                <Metric
                    className={rise}
                    style={{ animationDelay: "70ms" }}
                    label="Saved stories"
                    value={String(kept)}
                    chart={<Spark values={savedCounts} />}
                />
                <Metric
                    className={rise}
                    style={{ animationDelay: "140ms" }}
                    label="Quizzes taken"
                    value={String(quizzed)}
                    chart={<span className="grid size-9 place-items-center
                    rounded-full bg-lemon text-sm text-foreground">%</span>}
                />
                <Metric
                    className={cn(rise, "bg-primary text-primary-foreground")}
                    style={{
                        animationDelay: "21ms"
                    }}
                    label="Opened this year"
                    value={String(openedThisYear)}
                    chart={<Spark values={openedCounts} light />} light
                />
            </div>

            <div className="grid gap-4 xl:grid-cols-4">
                <section className={cn(deskPanel, rise, "p-5 xl:col-span-2")}
                    style={{
                        animationDelay: "120ms"
                    }}>
                    <div className="flex item-center justify-between">
                        <h2 className="flex items-center gap-2 text-lg font-semibold
                        text-primary">
                            Reading <span className="inline-flex items-center gap-1 text-sm font-medium
                            text-primary"><i className="size-2 rounded-full bg-primary" />This year</span>
                        </h2>
                        <span className="text-sm text-muted-foreground">{year}</span>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <Mini
                            label="Saved share"
                            value={`${keptShare}%`}
                            delta={savedDelta}
                            unit="saves"
                        />

                        <Mini
                            label="Stories opened"
                            value={opened.toLocaleString()}
                            delta={openedDelta}
                            unit="opens"
                        />
                    </div>

                    <LineChart values={openedCounts} />
                </section>

                <section className={cn(deskPanel, rise, "p-5")}
                    style={{ animationDelay: "180ms" }}>
                    <h2 className="text-lg font-semibold">Latest quiz</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{latest ? latest.quiz.title : "No score yet"}</p>
                    <p className="mt-3 text-3xl font-semibold text-primary">{latest ? `${latest.score} / ${latest.total}` : "_"}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{score}% of the questions</p>
                    <Gauge portion={score / 100} />
                </section>
                <section className={cn(deskPanel, rise, "p-5 text-center")} style={{ animationDelay: "240ms" }}>
                    <Avatar className="mx-auto size-16">
                        {user.image ? <AvatarImage src={user.image} alt="" /> : null}
                        <AvatarFallback className="bg-lemon text-xl font-semibold text-foreground">
                            {user.name.slice(0, 1) || "?"}
                        </AvatarFallback>
                    </Avatar>
                    <p className="mt-3 text-lg font-semibold">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                        <Count label="Saved" value={kept} />
                        <Count label="Opened" value={opened} />
                        <Count label="Quizzed" value={quizzed} />

                    </dl>
                </section>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
                <section className={cn(deskPanel, rise, "flex flex-col p-5")}
                    style={{
                        animationDelay: "200ms"
                    }}>
                    <h2 className="text-lg font-semibold">Pick up the story</h2>
                    <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-foreground">
                        {notice ? notice.excerpt || notice.title : "Open a story from the issue and it will wait here"}
                    </p>
                    <Link href={notice ? `/article/${notice.slug}` : "/"}
                        className="mt-auto inline-flex h-10 w-fit items-center rounded-full bg-primary px-4 text-sm
                        font-medium text-primary-foreground">
                        {notice ? "Open story" : "Browse the issue"}
                    </Link>
                </section>

                <section className={cn(deskPanel, rise, "p-5")}
                    style={{ animationDelay: "260ms" }}>
                    <h2 className="text-lg font-semibold">Recent reading</h2>
                    <ul className="mt-3 space-y-3">
                        {history.slice(0, 3).map((item) => (
                            <li key={item.id} className="flex items-center gap-3">
                                <i className="h-8 w-1 rounded-full bg-primary" />
                                <Link href={`/article/${item.slug}`} className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-medium text-foreground
                            hover:text-primary">{item.title}</span>
                            <span className="text-xs text-muted-foreground">
                                {format(new Date(item.readAt), "d MMM, h:ms a")}
                            </span>
                                    <span className="rounded-full bg-poster/15 px-2 py-0.5 text-xs font-medium
                            text-poster">Read</span>
                                </Link>
                            </li>
                        ))}
                        {history.length === 0 ? <li className="text-sm text-muted-foreground">Nothing opened yet.</li> : null}
                    </ul>
                </section>

                <section className={cn(deskPanel, rise, "flex flex-col items-center p-5 text-center")}
                    style={{ animationDelay: "320ms " }}>
                    <Fingerprint className="mt-2 size-16 text-primary" />
                    <h2 className="mt-4 text-lg font-semibold">Keep your desk</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Update your name, bio and profile</p>
                    <Link href="/dashboard/settings"
                        className="mt-auto inline-flex h-10 items-center rounded-full
                    bg-primary px-4 text-sm font-medium text-primary-foreground">
                        Open profile
                    </Link>
                </section>
            </div>
        </div>
    )
}

function Metric({
    label,
    value,
    chart,
    className,
    style,
    light
}: {
    label: string;
    value: string;
    chart: ReactNode;
    className?: string;
    style?: CSSProperties;
    light?: boolean;
}) {
    return (
        <section style={style} className={cn(deskPanel, "flex items-center justify-between gap-3 p-3", className)}>
            <div>
                <p className={cn("text-sm", light ? "text-primary-foreground/80" : "text-muted-foreground")}>{label}</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
            </div>
            {chart}
        </section>
    )
}

function Mini({ label, value, delta, unit }: { label: string, value: string, delta: number, unit: string }) {
    const up = delta >= 0;
    return (
        <div className="rounded-2xl bg-muted px-4 py-3">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
            <p className={cn("mt-0.5 text-xs font-medium", up ? "text-poster" : "text-destructive")}>
                {up ? "*" : ""}
                {delta} {unit} vs last month
            </p>
        </div>
    );
}

function Count({ label, value }: { label: string; value: number }) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-lg font-semibold">{value}</dd>
        </div>
    );
}

function Bars({ values }: { values: number[] }) {
    const max = Math.max(...values, 1);
    const bars = values.length ? values : [0];
    return (
        <span className="flex h-10 items-end gap-1"
            aria-hidden>
            {bars.map((value, index) => (
                <i key={index} className="w-1.5 rounded-sm bg-primary" style={{ height: `${Math.max(18, Math.round((value / max) * 100))}%` }} />
            ))}
        </span>
    );
}


function Spark({ values, light }: { values: number[]; light?: boolean }) {
    const width = 72;
    const height = 32;
    const max = Math.max(...values, 1);
    const step = width / Math.max(values.length - 1, 1)
    const d = values
        .map(
            (value, index) =>
                `${index === 0 ? "M" : "L"}${(index * step).toFixed(1)},${(
                    height -
                    4 -
                    (value / max) * (height - 8)
                ).toFixed(1)}`,
        )
        .join(" ");
    return (
        <svg viewBox={`0 0 ${width} ${height}`} className={cn('h-8 w-16', light
            ? "text-primary-foreground" : "text-primary")} aria-hidden>
            <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                strokeLinejoin="round" />
        </svg>
    )
}

function LineChart({ values }: { values: number[] }) {
    const width = 560;
    const height = 140;
    const max = Math.max(...values, 1);
    const step = width / Math.max(values.length - 1, 1);
    const d = values.map((value, index) => `${index ? "L" : "M"}${(index * step).toFixed(1)},${(height - 16 - (value / max) * (height - 36)).toFixed(1)}`).join(" ");
    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 h-36 w-full text-primary" role="img"
            aria-label="Stories opened by month">
            <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                strokeLinejoin="round" />
            <text x="0" y={height - 2} className="fill-muted-foreground" fontSize="11">
                {months[0]}
            </text>
            <text x={width} y={height - 2} textAnchor="end" className="fill-muted-foreground" fontSize="11">
                {months[11]}
            </text>
        </svg>
    )
}

function Gauge({ portion }: { portion: number }) {
    const amount = Math.max(0, Math.min(portion, 1));
    const length = Math.PI * 54;
    return (
        <svg viewBox="0 0 140 90" className="mx-auto mt-2 w-40" role="img" aria-label={`${Math.round(amount * 100)} percent`}>
            <path
                d="M16 74 A54 54 0 0 1 124 74"
                fill="none"
                className="text-muted"
                stroke="currentColor"
                strokeWidth="14"
                strokeLinecap="round"
            />

            <path
                d="M16 74 A54 54 0 0 1 124 74"
                fill="none"
                className="text-primary"
                stroke="currentColor"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={`${length * amount} ${length}`}
                pathLength={length}
            />
            <text x="70" y="68" textAnchor="middle" className="fill-foreground" fontSize="22"
                fontWeight="600">
                {Math.round(amount * 100)}
            </text>
        </svg>
    )
}