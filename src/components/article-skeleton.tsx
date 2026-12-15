import { Skeleton } from "./ui/skeleton";

export function ArticleSkeleton () {
    return (
        <div className="pb-16">
            <div className="mx-auto flex max-w-4xl flex-col items-center px-4 pt-8 sm:px-6
            lg:pt-14">
                <Skeleton className="h-3 w-40"/>
                <Skeleton className="mt-6 h-6 w-48 rounded-full"/>
                <Skeleton className="mt-5 h-12 w-full max-w-3xl sm:h-16"/>
                <Skeleton className="mt-3 h-12 w-2/3 sm:h-16"/>
                <Skeleton className="mt-5 h-5 w-full max-w-xl"/>
                <Skeleton className="mt-5 h-5 w-full max-w-md"/>
                <div className="mt-8 flex items-center gap-3">
                    <Skeleton className="size-11 rounded-full"/>
                    <div className="space-y-2">
                        <Skeleton className="h-3 w-28"/>
                        <Skeleton className="h-3 w-40"/>
                    </div>
                </div>
                <Skeleton className="mt-6 h-12 w-full"/>
            </div>
            <div className="mx-auto mt-10 grid max-w-7xl gap-8 px-4 sm:px-4 lg:mt-14
            lg:grid-cols-[3.5rme_minmax(0,1fr)_16rem] lg:px-8">
                <Skeleton className="hidden h-54 rounded-full lg:block"/>
                <div className="h-44 rounded-[2rem] border bg-card px-5 py-8 sm:px-10 sm:py-12">
                    <Skeleton className="h-44 w-full rounded-3xl"/>
                    {Array.from({ length: 8}, (_, index) => (
                    <Skeleton key={index} className="h-4 w-full"/>
                    ))}
                </div>
                    <Skeleton className="hidden h-72 rounded-3xl lg:block"/>
            </div>
        </div>
    )
}