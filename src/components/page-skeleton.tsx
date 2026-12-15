import { Skeleton } from "@/components/ui/skeleton";


export function PageSkeleton() {
    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-5 py-10">
            <Skeleton className="h-10 w-48"/>
            <Skeleton className="h-72 w-full rounded-3xl"/>
            <div className="grid gap-6 md:gird-cols-3">
                <Skeleton className="h-56 rounded-3xl"/>
                <Skeleton className="h-56 rounded-3xl"/>
                <Skeleton className="h-56 rounded-3xl"/>
            </div>
        </div>
    )
}