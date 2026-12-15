import { Bug, Newspaper, PenLine } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ContactForm } from "@/components/contact-form";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { currentUser } from "@/lib/auth-guards";
import { pageMetadata } from "@/lib/seo";


export const metadata = pageMetadata({
    title: "Contact",
    description: "Pitch a story, report a correction, or get help with your Lumina account.",
    path: "/contact"
});

const routes = [
    { icon: PenLine, title: "Pitch a story", body: "Send a two-line summary and any why now. Writers with an account can also draft on the writer desk" },
    { icon: Bug, title: "Corrections", body: "Link the story and quote the line. fixes are noted at the end f the piece." },
    { icon: Newspaper, title: "Newsletter", body: "Manage your week email from the link at the bottom of any issue." },
];

export default function ContactPage() {
    return (
        <div className="mx-auto grid w-full max-w-6xl gap-8 py-10 sm:px-6
        lg:grid-cols-[1fr_1.3fr] lg:py-14">
            <div>
                <p className="text-sm font- text-primary">Contact</p>
                <h1 className="mt-2 font-sans text-4xl font-bold tracking-tight sm:text-5xl">
                    Write to the desk
                </h1>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                    Every message goes to the editors. For quick questions about stories on te site, try {""}
                    <Link href="/chat" className="font-medium text-primary hover:underline">
                        Ask Lumina
                    </Link>
                    .
                </p>
                <ul className="mt-8 grid gap-2">
                    {routes.map((route) => (
                        <li key={route.title} className="flex gap-3 rounded-2xl border border-border
                        bg-card p-4">
                            <route.icon className="mt-0.5 size-5 shrink-0 text-primary "/>
                            <div>
                                <h2 className="text-sm font-semibold">{route.title}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">{route.body}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
            <Card className="rounded-3xl">
                <CardContent className="p-5 sm:p-7">
                    <Suspense fallback={<ContactSkeleton/>}>
                        <Prefilled/>
                    </Suspense>
                </CardContent>
            </Card>
        </div>
    )
}

async function Prefilled() {
    const user = await currentUser();
    return <ContactForm name={user?.name ?? ""} email={user?.email ?? ""}/>
}

function ContactSkeleton() {
    return (
        <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-14"/>
                <Skeleton className="h-14"/>
            </div>
                <Skeleton className="h-14"/>
                <Skeleton className="h-40"/>
                <Skeleton className="h-9 w-36 rounded-full"/>
        </div>
    )
}