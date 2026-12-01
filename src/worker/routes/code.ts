import { Hono } from "hono";
import { isAllowed } from "../lib/whitelist";
import { log } from "../lib/log";
import { getSession } from "../lib/session";
import { totp } from "../lib/totp";

const code = new Hono<{ Bindings: Env }>();

code.get("/code", async (c) => {
	const session = await getSession(c);
	if (!session) return c.json({ error: "尚未登入" }, 401);
	// 每次都重新比對，從白名單移除並部署後立即失效
	if (!isAllowed(session.email)) return c.json({ error: "此帳號不在白名單內" }, 403);

	const { success } = await c.env.CODE_LIMITER.limit({ key: session.email.toLowerCase() });
	if (!success) return c.json({ error: "請求過於頻繁，請稍後再試" }, 429);

	const result = await totp(c.env.TOTP_SECRET);
	if (c.req.query("manual") === "1") log("code_issued", session.email, c.req.raw);
	return c.json(result);
});

export default code;
