import "server-only";
import {z} from "zod";
import { clientIp } from "./rate-limit";

const captchaField = z.object({ captcha: z.string().max(4096).optional() });


export function captchaForm(input: unknown): string | undefined {
    return captchaField.safeParse(input).data?.captcha;
}



export async function verifyHuman(token: string | undefined): Promise<boolean> {
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) return true;
    if (!token) return false;
    const body = new URLSearchParams({ secret, response: token});
    const ip = await clientIp();
    if (ip !== "local") body.set("remote_ip", ip);
    try {
        const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", 
            { method: "POST", body});
        const result = (await response.json()) as { success?: boolean};
        return result.success === true;
    } catch (error) {
        console.error("[turnstile]", error);
        return false;
    }
}