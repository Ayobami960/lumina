export function DeskHeading({ title, description, action}: { title: string, description?: string;
    action?: React.ReactNode }) {
        return (
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
                    {description ? <p className="mt-2 max-w-2xl text-sm text-muted-foreground
                    sm:text-base">
                        {description}
                    </p> : null}
                </div>
                {action}
            </div>
        )
    }