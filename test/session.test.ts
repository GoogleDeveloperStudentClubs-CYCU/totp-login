import { describe, expect, it } from "vitest";
import { signToken, verifyToken } from "../src/worker/lib/session";

const SECRET = "test-secret-that-is-at-least-32-bytes-long!";
const user = { email: "a@example.com", name: "A", picture: "" };

describe("session token", () => {
	it("正確簽發可驗證", async () => {
		const t = await signToken(user, SECRET, "session", 60);
		expect(await verifyToken(t, SECRET, "session")).toMatchObject(user);
	});

	it("錯誤 secret 被拒絕", async () => {
		const t = await signToken(user, "another-secret-another-secret-another!!", "session", 60);
		expect(await verifyToken(t, SECRET, "session")).toBeNull();
	});

	it("竄改 payload 被拒絕", async () => {
		const [h, , s] = (await signToken(user, SECRET, "session", 60)).split(".");
		const forged = btoa(JSON.stringify({ ...user, email: "evil@example.com", aud: "session" })).replace(/=+$/, "");
		expect(await verifyToken(`${h}.${forged}.${s}`, SECRET, "session")).toBeNull();
	});

	it("過期被拒絕", async () => {
		const t = await signToken(user, SECRET, "session", -10);
		expect(await verifyToken(t, SECRET, "session")).toBeNull();
	});

	it("其他用途的 token 不能當 session", async () => {
		const t = await signToken({ email: user.email }, SECRET, "denied", 60);
		expect(await verifyToken(t, SECRET, "session")).toBeNull();
	});

	it("alg=none 被拒絕", async () => {
		const header = btoa(JSON.stringify({ alg: "none" })).replace(/=+$/, "");
		const body = btoa(JSON.stringify({ ...user, aud: "session", exp: 9999999999 })).replace(/=+$/, "");
		expect(await verifyToken(`${header}.${body}.`, SECRET, "session")).toBeNull();
	});

	it("空值回傳 null", async () => {
		expect(await verifyToken(undefined, SECRET, "session")).toBeNull();
	});
});
