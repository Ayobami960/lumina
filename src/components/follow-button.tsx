import  { FollowToggle } from "@/components/follow-toggle"
import { currentUser } from "@/lib/auth-guards";
import { isFollowing } from "@/lib/follows";

export async function FollowButton({
    kind,
    targetId,
    label,
    size,
}: {
    kind: "CATEGORY" | "AUTHOR";
    targetId: string;
    label: string;
    size?: "sm" | "default";
}) {
    const user = await currentUser();
    if (user && kind === "AUTHOR" && user.id === targetId) return null;
    const following = user ? await isFollowing(user.id, kind, targetId) : false;
    return <FollowToggle kind={kind} targetId={targetId} label={label} following={following}
    signedIn={Boolean(user)} size={size}/>;
}