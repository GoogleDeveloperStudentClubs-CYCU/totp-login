import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type JWTPayload } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { verifyIdToken } from "../src/worker/lib/google";

const CLIENT_ID = "ours.apps.googleusercontent.com";
const NONCE = "nonce-123";
let keys: ReturnType<typeof createLocalJWKSet>;
let privateKey: CryptoKey;

const base: JWTPayload = {
	iss: "https://accounts.google.com",
	aud: CLIENT_ID,
	nonce: NONCE,
	email: "a@example.com",
	email_verified: true,
	name: "A",
};

const sign = (payload: JWTPayload, key = privateKey, exp = "5m") =>
	new SignJWT(payload).setProtectedHeader({ alg: "RS256", kid: "k1" }).setExpirationTime(exp).sign(key);

beforeAll(async () => {
	const pair = await generateKeyPair("RS256");
	privateKey = pair.privateKey;
	keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: "k1", alg: "RS256" }] });
});

describe("verifyIdToken", () => {
	it("合法 token 通過", async () => {
		expect(await verifyIdToken(await sign(base), CLIENT_ID, NONCE, keys)).toMatchObject({ email: "a@example.com" });
	});

	it.each<[string, JWTPayload]>([
		["其他 OAuth client（aud 不符）", { ...base, aud: "someone-else.apps.googleusercontent.com" }],
		["iss 不符", { ...base, iss: "https://evil.example.com" }],
		["nonce 不符", { ...base, nonce: "other" }],
		["email 未驗證", { ...base, email_verified: false }],
		["沒有 email", { ...base, email: undefined }],
	])("%s → 拒絕", async (_, payload) => {
		await expect(verifyIdToken(await sign(payload), CLIENT_ID, NONCE, keys)).rejects.toThrow();
	});

	it("過期 → 拒絕", async () => {
		await expect(verifyIdToken(await sign(base, privateKey, "-1m"), CLIENT_ID, NONCE, keys)).rejects.toThrow();
	});

	it("非 Google 金鑰簽的 → 拒絕", async () => {
		const other = await generateKeyPair("RS256");
		await expect(verifyIdToken(await sign(base, other.privateKey), CLIENT_ID, NONCE, keys)).rejects.toThrow();
	});
});
