import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import { COOKIE, getSession, verifyToken } from "../lib/session";

const me = new Hono<{ Bindings: Env }>();

me.get("/me", async (c) => {
	const session = await getSession(c);
	if (session) return c.json(session);
	const denied = await verifyToken<{ email: string }>(getCookie(c, COOKIE.denied), c.env.SESSION_SECRET, "denied");
	if (denied) return c.json({ error: "此帳號不在白名單內", email: denied.email }, 403);
	return c.json({ error: "尚未登入" }, 401);
});

export default me;
