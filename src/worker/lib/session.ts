import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { SESSION_TTL_HOURS } from "../config";

export type Session = { email: string; name: string; picture: string };

/** 同一把 SESSION_SECRET 簽三種 token，用 aud 區分用途，避免互相冒用 */
type Purpose = "session" | "oauth" | "denied";

export const COOKIE = { session: "session", oauth: "oauth", denied: "denied" } as const;
export const SESSION_TTL = SESSION_TTL_HOURS * 3600;

const key = (secret: string) => new TextEncoder().encode(secret);

export function signToken(payload: JWTPayload, secret: string, purpose: Purpose, ttlSeconds: number) {
	return new SignJWT(payload)
		.setProtectedHeader({ alg: "HS256" })
		.setAudience(purpose)
		.setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
		.sign(key(secret));
}

export async function verifyToken<T>(token: string | undefined, secret: string, purpose: Purpose): Promise<T | null> {
	if (!token) return null;
	try {
		const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"], audience: purpose });
		return payload as T;
	} catch {
		return null;
	}
}

type Ctx = Context<{ Bindings: Env }>;

export function setTokenCookie(c: Ctx, name: string, value: string, maxAge: number, path = "/") {
	setCookie(c, name, value, { httpOnly: true, secure: true, sameSite: "Lax", path, maxAge });
}

export function clearCookie(c: Ctx, name: string, path = "/") {
	deleteCookie(c, name, { httpOnly: true, secure: true, sameSite: "Lax", path });
}

export async function getSession(c: Ctx): Promise<Session | null> {
	const s = await verifyToken<Partial<Session>>(getCookie(c, COOKIE.session), c.env.SESSION_SECRET, "session");
	return s && typeof s.email === "string"
		? { email: s.email, name: s.name ?? "", picture: s.picture ?? "" }
		: null;
}
