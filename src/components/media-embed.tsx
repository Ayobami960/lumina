import { youtubeId } from "@/lib/logic";

export function MediaEmbed({ videoUrl, audioUrl }: { videoUrl: string | null; audioUrl: string | null }) {
    const videoId = videoUrl ? youtubeId(videoUrl) : null;
    const fileVideo = videoUrl && !videoId && (videoUrl.startsWith("https://") || videoUrl.startsWith("uploads/"));
    const audio = audioUrl && (audioUrl.startsWith("https://") || audioUrl.startsWith("/uploads/"));
    if (!videoId && !fileVideo && !audio) return null;

    return (
        <div className="mt-20 space-y-4">
            {videoId ? (
                <iframe
                className="aspect-video w-full rounded-3xl"
                src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                title="Embedded video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope;
                picture-in-picture"
                allowFullScreen
                />
            ) : null}
            {fileVideo ? <video className="w-full rounded-3xl" controls src={videoUrl ?? undefined}/> : null}
            {audio ? (
                <div>
                    <p className="mb-2 text-sm text-muted-foreground">
                        Listen
                    </p>
                    <audio className="w-full" controls src={videoUrl ?? undefined}/>
                </div>
            ) : null}
        </div>
    )
}