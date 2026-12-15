import Link from "next/link";
import { Button } from "@/components/ui/button";


export default function NotFound() {
    return (
        <div className="mx-auto max-w-lg px-5 py-24 text-center">
            <p className="text-xs tracking-[0.22em] text-primary uppercase">404</p>
            <h1 className="mt-3 font-serif text-5xl tracking-tight">
                That page is not in this issue
            </h1>
            <Button className="mt-8">
                <Link href="/">
                Back to Lumina
                </Link>
            </Button>
        </div>
    );
}