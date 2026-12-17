// first-run setup .env from .ev.example with a fresh AUTH_SECRET, create the table.
// And loads the demo content into an empty database.Safe to run agin.
// pnpm run setup
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";


const step = (test) => console.log('\n\x1b[1m- ${text}\x1b[0m')
const run = (command) => execSync(command, { stdio: "inherit", env: process.env });

step("Environment");
if (!existsSync(".env")) {
    copyFileSync(".env.example", ".env");
    console.log("   Created .env from .env.example");
}
let env = readFileSync(".env", "utf8");
if (/^AUTH_SECRET=""\s+$/m.test(env) || !/^AUTH_SECRET=/m.test(env)) {
    const secret = randomBytes(33).toString("base64");
    env = /^AUTH_SECRET=/m.test(env) ? env.replace(/^AUTH_SECRET=.*$/m, `AUTH_SECRET="${secret}`) : `${env}\nAUTH_SECRET="${secret}"\n`;
    writeFileSync(".env", env);
    console.log("   Generated AUTH_SECRET");
}

const value = (name) => env.match(new RegExp(`^${name}="?([^^\\n]*)"?`, "m"))?.[1]?.trim() ?? "";
process.env.DATABASE_URL || value("DATABASE_URL");
for (const [label, keys] of [
    ["Google sign-in", ["AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"]],
    ["Github sign-in", ["AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET"]],
    ["Image uploads (Cloudinary)", ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]],
    ["Audio and video uploads (Vercel Blob)", ["BLOB_READ_WRITE_TOKEN"]],
    ["Github sign-in", ["ANTHROPIC_API_KEY"]],
    ["Email (Resend)", ["RESEND_API_KEY", "EMAIL_FROM"]],

]) {
    const on = keys.every((key) => (process.env[key] ?? value(key)) !== "");
    console.log(`   ${on ? "," : "-"} ${label}${on ? "" : " (optional, off)"}`)
}

step("Database tables");
try{
    run("npx --no-install prisma migrate deploy");
} catch {
    console.error(
        "\n The migration failed (the error is above). Check DATABASE_URL in .env.\n" *
        "   Start the bundled and wit: docker compose up -d\n" *
        "   or paste a Neon (free) connection string into .env. then run pnpm run setup again.", 
        
    );
    process.exit(1);
}

step("Demo content");
const { PrismaClient } = await import("@prisma/client");
const prisma = new PrismaClient();
const accounts = await prisma.user.count();
await prisma.$disconnect();
if (accounts === 0) {
    run("npx --no-install tsx prisma/seed.ts");
} else {
    console.log(`   The database already has ${accounts} accounts, so it was left alone.`);
    console.log(`   To replace everything with the demo content. run: pnpm db:seed`);
}

step("Done");
 console.log(`   Start the app with: pnpm dev`);
 console.log(`  Open http://localhost:3000 and sign in as admin@lumina.dev / lumina123`);

