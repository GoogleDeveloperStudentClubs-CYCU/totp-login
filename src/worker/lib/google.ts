import { base64url, createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export const randomToken = () => base64url.encode(crypto.getRandomValues(new Uint8Array(32)));

export async function pkceChallenge(verifier: string) {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
	return base64url.encode(new Uint8Array(digest));
}

export const redirectUri = (env: Env) => `${env.APP_URL}/api/auth/callback`;

export function buildAuthUrl(env: Env, p: { state: string; nonce: string; challenge: string }) {
	const url = new URL(AUTH_ENDPOINT);
	url.search = new URLSearchParams({
		client_id: env.GOOGLE_CLIENT_ID,
		redirect_uri: redirectUri(env),
		response_type: "code",
		scope: "openid email profile",
		prompt: "select_account",
		state: p.state,
		nonce: p.nonce,
		code_challenge: p.challenge,
		code_challenge_method: "S256",
	}).toString();
	return url.toString();
}

export async function exchangeCode(env: Env, code: string, verifier: string): Promise<string> {
	const res = await fetch(TOKEN_ENDPOINT, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({
			code,
			client_id: env.GOOGLE_CLIENT_ID,
			client_secret: env.GOOGLE_CLIENT_SECRET,
			redirect_uri: redirectUri(env),
			grant_type: "authorization_code",
			code_verifier: verifier,
		}),
	});
	if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`);
	const body = await res.json<{ id_token?: string }>();
	if (!body.id_token) throw new Error("No id_token in token response");
	return body.id_token;
}

/** 驗證 id_token 的簽章、iss、aud、exp、nonce、email_verified */
export async function verifyIdToken(idToken: string, clientId: string, nonce: string, keys: JWTVerifyGetKey = JWKS) {
	const { payload } = await jwtVerify(idToken, keys, { issuer: ISSUERS, audience: clientId });
	if (payload.nonce !== nonce) throw new Error("Nonce mismatch");
	if (payload.email_verified !== true || typeof payload.email !== "string") throw new Error("Email not verified");
	return {
		email: payload.email,
		name: typeof payload.name === "string" ? payload.name : "",
		picture: typeof payload.picture === "string" ? payload.picture : "",
	};
}
