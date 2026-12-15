import { ImageResponse} from "next/og";
import { getPublishedArticle} from "@/lib/queries";

export const alt = "Lumina story";
export const size = { width: 1200, height: 630};
export const contentType = "image/png";


export default async function Image({ params }: { params: Promise<{ slug: string}>}){

    const { slug } = await params;
    const article  = await getPublishedArticle(slug)
    const title = article?.title ?? "Lumina";
    const cover = article?.coverImage.startsWith("http") ? article.coverImage : null;
    
    

    return new ImageResponse(
        (
            <div style={{ width: "100%", height: "100%", display: "flex", position: "relative",
                background: "#1c1a17", color: "white"}}>
                    {cover ? (
                        <img src={cover} alt="" width={1200} height={630} style={{ position: "absolute",
                        top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover"}} />
                    ) : null}
            <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%",
                display: "flex", backgroundImage: "linear-gradient(180deg, rgba(20,18,16,0.1) 0%, rgba(20,18,16,0.55) 45%, rgba(20,18,16,0.95) 100%)"
            }}/>
            <div style={{ position: "relative", display: "flex", flexDirection: "column",
                justifyContent: "flex-end", padding: "64px 72px", width: "100%"
            }}>
                {article ? (
                    <div style={{ display: "flex", alignSelf: "flex-start", background: "#c4703f",
                        borderRadius: 999, padding: "8px 18px", fontSize: 24, fontWeight: 600,
                        letterSpacing: 2, textTransform: "uppercase" }}>
                            {article.categoryName}
                    </div>
                ) : null}
                <div style={{ marginTop: 24, fontSize: title.length > 60 ? 58 : 72, fontWeight: 700,
                    lineHeight: 1.05, letterSpacing: -1.5
                }}>
                    {title}
                </div>
                <div style={{ marginTop: 32, display: "flex", justifyContent: "space-between",
                    alignItems: "center", fontSize: 28, opacity: 0.9}}>
                    <span>{article ? `By ${article.authorName}` : "A calmer place for technology"}</span>
                    <div style={{ display: "flex", fontWeight: 700}}>
                        <span>Lumina</span>
                        <span style={{ color: "#c4703f"}}>.</span>
                    </div>
                </div>
            </div>
        </div>
        ),
        size,
    );
}
    
