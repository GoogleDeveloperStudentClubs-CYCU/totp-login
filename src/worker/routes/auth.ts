import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import { isAllowed } from "../lib/whitelist";
import { buildAuthUrl, exchangeCode, pkceChallenge, randomToken, verifyIdToken } from "../lib/google";
import { log } from "../lib/log";
import { COOKIE, SESSION_TTL, clearCookie, getSession, setTokenCookie, signToken, verifyToken } from "../lib/session";

type OAuthState = { state: string; nonce: string; verifier: string };
const OAUTH_PATH = "/api/auth";
const OAUTH_TTL = 600;
const DENIED_TTL = 300;

const auth = new Hono<{ Bindings: Env }>();

auth.use(async (c, next) => {
	const ip = c.req.header("cf-connecting-ip") ?? "unknown";
	const { success } = await c.env.AUTH_LIMITER.limit({ key: ip });
	if (!success) return c.json({ error: "請求過於頻繁，請稍後再試" }, 429);
	await next();
});

auth.get("/login", async (c) => {
	const s: OAuthState = { state: randomToken(), nonce: randomToken(), verifier: randomToken() };
	const token = await signToken(s, c.env.SESSION_SECRET, "oauth", OAUTH_TTL);
	setTokenCookie(c, COOKIE.oauth, token, OAUTH_TTL, OAUTH_PATH);
	const url = buildAuthUrl(c.env, { state: s.state, nonce: s.nonce, challenge: await pkceChallenge(s.verifier) });
	return c.redirect(url, 302);
});

auth.get("/callback", async (c) => {
	const { code, state, error } = c.req.query();
	const saved = await verifyToken<OAuthState>(getCookie(c, COOKIE.oauth), c.env.SESSION_SECRET, "oauth");
	clearCookie(c, COOKIE.oauth, OAUTH_PATH);

	if (error) return c.redirect("/", 302); // 使用者在 Google 頁面取消
	if (!code || !state || !saved || state !== saved.state) return c.redirect("/error", 302);

	let user;
	try {
		const idToken = await exchangeCode(c.env, code, saved.verifier);
		user = await verifyIdToken(idToken, c.env.GOOGLE_CLIENT_ID, saved.nonce);
	} catch (err) {
		console.error("OAuth callback failed:", err instanceof Error ? err.message : err);
		return c.redirect("/error", 302);
	}

	if (!isAllowed(user.email)) {
		log("denied", user.email, c.req.raw);
		clearCookie(c, COOKIE.session);
		const denied = await signToken({ email: user.email }, c.env.SESSION_SECRET, "denied", DENIED_TTL);
		setTokenCookie(c, COOKIE.denied, denied, DENIED_TTL);
		return c.redirect("/denied", 302);
	}

	log("login", user.email, c.req.raw);
	clearCookie(c, COOKIE.denied);
	setTokenCookie(c, COOKIE.session, await signToken(user, c.env.SESSION_SECRET, "session", SESSION_TTL), SESSION_TTL);
	return c.redirect("/code", 302);
});

auth.post("/logout", async (c) => {
	const session = await getSession(c);
	if (session) log("logout", session.email, c.req.raw);
	clearCookie(c, COOKIE.session);
	clearCookie(c, COOKIE.denied);
	return c.json({ ok: true });
});

export default auth;
