
import "server-only";


export function oAuthProviders(){
    return {
        google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
        github: Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET),
    };
}

export type OAuthProviders = ReturnType<typeof oAuthProviders>;

