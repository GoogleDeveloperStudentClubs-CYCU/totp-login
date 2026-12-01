// RFC 6238 TOTP：HMAC-SHA1、6 位數、30 秒週期
export const PERIOD = 30;
const DIGITS = 6;
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Decode(input: string): Uint8Array<ArrayBuffer> {
	// Google 顯示的金鑰是小寫、每 4 字一組空白
	const clean = input.replace(/[\s=-]/g, "").toUpperCase();
	const out: number[] = [];
	let bits = 0;
	let value = 0;
	for (const ch of clean) {
		const idx = BASE32.indexOf(ch);
		if (idx < 0) throw new Error("Invalid Base32 character");
		value = (value << 5) | idx;
		bits += 5;
		if (bits >= 8) {
			bits -= 8;
			out.push((value >>> bits) & 0xff);
			value &= (1 << bits) - 1;
		}
	}
	return new Uint8Array(out);
}

export async function hotp(key: Uint8Array<ArrayBuffer>, counter: number): Promise<string> {
	const msg = new DataView(new ArrayBuffer(8));
	msg.setUint32(0, Math.floor(counter / 2 ** 32));
	msg.setUint32(4, counter >>> 0);
	const hmacKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
	const mac = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, msg));
	const offset = mac[19] & 0x0f;
	const bin =
		((mac[offset] & 0x7f) << 24) | (mac[offset + 1] << 16) | (mac[offset + 2] << 8) | mac[offset + 3];
	return String(bin % 10 ** DIGITS).padStart(DIGITS, "0");
}

export async function totp(secretBase32: string, nowMs = Date.now()) {
	const seconds = Math.floor(nowMs / 1000);
	const code = await hotp(base32Decode(secretBase32), Math.floor(seconds / PERIOD));
	return { code, period: PERIOD, remaining: PERIOD - (seconds % PERIOD) };
}
