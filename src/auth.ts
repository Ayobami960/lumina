
import "server-only";

import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";

import bcrypt from "bcryptjs";

import { uniqueUserSlug } from "@/lib/people";
import { prisma } from "@/lib/prisma";
import {
  clearLimit,
  ipFrom,
  rateLimit,
} from "@/lib/rate-limit";
import { credentialsSchema } from "@/lib/schemas/auth";

import "@/types/auth";

/* -------------------------------------------------------------------------- */
/*                              Configuration                                */
/* -------------------------------------------------------------------------- */

const authSecret = process.env.AUTH_SECRET;

if (!authSecret) {
  throw new Error(
    "AUTH_SECRET is missing. Add a secure AUTH_SECRET to your .env file."
  );
}

const googleId = process.env.AUTH_GOOGLE_ID;
const googleSecret = process.env.AUTH_GOOGLE_SECRET;

const githubId = process.env.AUTH_GITHUB_ID;
const githubSecret = process.env.AUTH_GITHUB_SECRET;

/* -------------------------------------------------------------------------- */
/*                                Error Types                                 */
/* -------------------------------------------------------------------------- */

class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}

/* -------------------------------------------------------------------------- */
/*                              Auth Providers                                */
/* -------------------------------------------------------------------------- */

const providers = [
  Credentials({
    credentials: {
      email: {
        label: "Email",
        type: "email",
      },
      password: {
        label: "Password",
        type: "password",
      },
    },

    async authorize(credentials, request) {
      // Validate incoming credentials.
      const parsed = credentialsSchema.safeParse(credentials);

      if (!parsed.success) {
        return null;
      }

      const email = parsed.data.email.toLowerCase();

      // Rate-limit login attempts by IP and email.
      const attempts = `login:${ipFrom(request.headers)}:${email}`;

      if (!rateLimit(attempts, 8, 15 * 60 * 1000)) {
        throw new TooManyAttempts();
      }

      // Find the account.
      const user = await prisma.user.findUnique({
        where: {
          email,
        },
      });

      if (
        !user ||
        user.banned ||
        user.passwordHash.startsWith("oauth:")
      ) {
        return null;
      }

      // Verify password.
      const passwordValid = await bcrypt.compare(
        parsed.data.password,
        user.passwordHash
      );

      if (!passwordValid) {
        return null;
      }

      // Clear failed attempts after successful authentication.
      clearLimit(attempts);

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        role: user.role,
      };
    },
  }),

  // Google authentication.
  ...(googleId && googleSecret
    ? [
        Google({
          clientId: googleId,
          clientSecret: googleSecret,
        }),
      ]
    : []),

  // GitHub authentication.
  ...(githubId && githubSecret
    ? [
        GitHub({
          clientId: githubId,
          clientSecret: githubSecret,
        }),
      ]
    : []),
];

/* -------------------------------------------------------------------------- */
/*                             NextAuth Instance                              */
/* -------------------------------------------------------------------------- */

export const {
  handlers,
  auth,
  signIn,
  signOut,
} = NextAuth({
  secret: authSecret,

  trustHost: true,

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers,

  /* ------------------------------------------------------------------------ */
  /*                                  Logger                                  */
  /* ------------------------------------------------------------------------ */

  logger: {
    error(error) {
      if (
        error.name === "JWTSessionError" &&
        (error.cause as { err?: Error } | undefined)?.err?.message ===
          "no matching decryption secret"
      ) {
        return;
      }

      console.error(`[auth][error] ${error.name}`);
    },
  },

  /* ------------------------------------------------------------------------ */
  /*                                Callbacks                                 */
  /* ------------------------------------------------------------------------ */

  callbacks: {
    /**
     * Validate and synchronize OAuth accounts.
     */
    async signIn({ user, account, profile }) {
      if (!account || account.provider === "credentials") {
        return true;
      }

      const email = user.email?.trim().toLowerCase();

      if (!email) {
        return false;
      }

      // Reject unverified Google email addresses.
      if (
        account.provider === "google" &&
        (profile as { email_verified?: boolean } | undefined)
          ?.email_verified === false
      ) {
        return false;
      }

      // Find existing account.
      const existing = await prisma.user.findUnique({
        where: {
          email,
        },
      });

      // Block banned accounts.
      if (existing?.banned) {
        return false;
      }

      // Create a new account when necessary.
      if (!existing) {
        const name =
          user.name?.trim() ||
          email.split("@")[0] ||
          "Reader";

        await prisma.user.create({
          data: {
            email,
            name,
            slug: await uniqueUserSlug(name),
            image: user.image,
            passwordHash: `oauth:${crypto.randomUUID()}`,
            role: "USER",
          },
        });
      } else if (user.image && existing.image !== user.image) {
        // Synchronize the profile image.
        await prisma.user.update({
          where: {
            id: existing.id,
          },
          data: {
            image: user.image,
          },
        });
      }

      return true;
    },

    /**
     * Store the authenticated user information in the JWT.
     */

        async jwt({ token, user, account }) {
          const email = (
            user?.email ?? token.email
          )?.trim().toLowerCase();
    
          // Authorization-sensitive fields come from the database, not a login-time
          // or cached JWT value. This keeps session role data synchronized after
          // credentials or admin role changes.
          const dbUser = token.sub
            ? await prisma.user.findUnique({
                where: { id: token.sub },
              })
            : email
              ? await prisma.user.findUnique({
                  where: { email },
                })
              : null;
    
          if (!dbUser || dbUser.banned) {
            token.sub = undefined;
            token.role = undefined;
            return token;
          }
    
          token.sub = dbUser.id;
          token.role = dbUser.role;
          token.name = dbUser.name;
          token.email = dbUser.email;
          token.picture = dbUser.image;
    
          // Explicitly handle initial credentials/OAuth sign-in values only as
          // fallbacks. The database lookup above is authoritative.
          if (account?.provider === "credentials" && user?.id) {
            token.sub = dbUser.id;
          }
    
          return token;
        },
    // async jwt({ token, user, account }) {
    //   // Credentials authentication.
    //   if (account?.provider === "credentials" && user) {
    //     token.sub = user.id;
    //     token.role = user.role;

    //     return token;
    //   }

    //   // OAuth authentication.
    //   const email = (
    //     user?.email ?? token.email
    //   )?.trim().toLowerCase();

    //   if (
    //     email &&
    //     account &&
    //     account.provider !== "credentials"
    //   ) {
    //     const dbUser = await prisma.user.findUnique({
    //       where: {
    //         email,
    //       },
    //     });

    //     if (dbUser && !dbUser.banned) {
    //       token.sub = dbUser.id;
    //       token.role = dbUser.role;
    //       token.name = dbUser.name;
    //       token.email = dbUser.email;
    //       token.picture = dbUser.image;
    //     }
    //   }

    //   return token;
    // },

    /**
     * Expose authenticated user information to the session.
     */
    session({ session, token }) {
      if (session.user && token.sub && token.role) {
        session.user.id = token.sub;
        session.user.role = token.role;
      }

      return session;
    },
  },
});
