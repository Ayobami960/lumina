
"use client";

import { useRouter } from "next/navigation";
import type { Key } from "react-aria-components";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

type ArticleSortValue = "newest" | "oldest" | "reads";

interface ArticleSortProps {
    q: string;
    category: string;
    tag: string;
    sort: string;
}

const sortOptions: {
    id: ArticleSortValue;
    label: string;
}[] = [
    { id: "newest", label: "Newest" },
    { id: "oldest", label: "Oldest" },
    { id: "reads", label: "Most read" },
];

export function ArticleSort({
    q,
    category,
    tag,
    sort,
}: ArticleSortProps) {
    const router = useRouter();

    const selectedSort: ArticleSortValue = sortOptions.some(
        (option) => option.id === sort
    )
        ? (sort as ArticleSortValue)
        : "newest";

    function handleSortChange(value: Key | null) {
        if (value === null) return;

        const selectedValue = String(value);

        const isValid = sortOptions.some(
            (option) => option.id === selectedValue
        );

        if (!isValid) return;

        const params = new URLSearchParams();

        if (q) params.set("q", q);
        if (category) params.set("category", category);
        if (tag) params.set("tag", tag);

        if (selectedValue !== "newest") {
            params.set("sort", selectedValue);
        }

        const query = params.toString();

        router.push(
            query ? `/articles?${query}` : "/articles"
        );
    }

    return (
        <Select
            aria-label="Sort articles"
            value={selectedSort}
            onChange={handleSortChange}
            className="w-full"
        >
            <SelectTrigger
                className="w-full bg-background"
                aria-label="Sort articles"
            >
                <SelectValue>
                    {({ selectedText }) =>
                        selectedText || "Sort articles"
                    }
                </SelectValue>
            </SelectTrigger>

            <SelectContent>
                {sortOptions.map((option) => (
                    <SelectItem
                        key={option.id}
                        id={option.id}
                        textValue={option.label}
                    >
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
