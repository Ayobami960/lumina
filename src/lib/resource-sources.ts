export const resourceSources = ["unsplash", "pexels", "pixabay", "giphy", "freesound", "youtube"] as const;
export type ResourceSource = (typeof resourceSources)[number];

export type ResourceHit = {
    id: string;
    title: string;
    preview: string;
    url: string;
    kind: "image" | "audio" | "video";
    author: string;
    source: ResourceSource;
    download?: string;
};

export function isResourceSource(value: string): value is ResourceSource  {
    return ( resourceSources as readonly string[]).includes(value);
}