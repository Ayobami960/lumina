import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth-guards";

export default async function WriterArticlesPage() {
    await requireRole(["WRITER"]);
    redirect("/writer");
}
