import { Hono } from "hono";
import auth from "./routes/auth";
import code from "./routes/code";
import me from "./routes/me";

const app = new Hono<{ Bindings: Env }>().basePath("/api");

app.use(async (c, next) => {
	await next();
	c.header("Cache-Control", "no-store");
	c.header("Referrer-Policy", "no-referrer");
	c.header("X-Content-Type-Options", "nosniff");
	c.header("X-Frame-Options", "DENY");
});

app.route("/auth", auth);
app.route("/", me);
app.route("/", code);

app.notFound((c) => c.json({ error: "找不到此 API" }, 404));
app.onError((err, c) => {
	console.error("Unhandled error:", err instanceof Error ? err.message : err);
	return c.json({ error: "伺服器發生錯誤，請稍後再試" }, 500);
});

export default app;
