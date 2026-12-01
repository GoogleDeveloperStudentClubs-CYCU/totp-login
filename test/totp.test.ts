import { describe, expect, it } from "vitest";
import { base32Decode, totp } from "../src/worker/lib/totp";

// RFC 6238 Appendix B（SHA1），金鑰為 ASCII "12345678901234567890"。
// RFC 給的是 8 位數；6 位數就是同一個值取後 6 位。
const SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const VECTORS: [number, string][] = [
	[59, "94287082"],
	[1111111109, "07081804"],
	[1111111111, "14050471"],
	[1234567890, "89005924"],
	[2000000000, "69279037"],
	[20000000000, "65353130"],
];

describe("totp", () => {
	it.each(VECTORS)("t=%i → %s", async (t, expected) => {
		const r = await totp(SECRET, t * 1000);
		expect(r.code).toBe(expected.slice(-6));
		expect(r.period).toBe(30);
		expect(r.remaining).toBe(30 - (t % 30));
	});

	it("接受 Google 顯示的小寫、含空白金鑰", async () => {
		const spaced = SECRET.toLowerCase().replace(/(.{4})/g, "$1 ");
		expect((await totp(spaced, 59_000)).code).toBe("287082");
	});

	it("base32 解碼正確", () => {
		expect(new TextDecoder().decode(base32Decode(SECRET))).toBe("12345678901234567890");
		expect(() => base32Decode("ABC1")).toThrow();
	});
});
