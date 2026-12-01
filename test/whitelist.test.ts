import { describe, expect, it } from "vitest";
import { isAllowed } from "../src/worker/lib/whitelist";

describe("白名單比對", () => {
	const list = [{ email: "Member@Example.com ", note: "#1 test" }];

	it("大小寫與前後空白不影響比對", () => {
		expect(isAllowed("  member@EXAMPLE.COM ", list)).toBe(true);
	});

	it("不在名單內一律拒絕", () => {
		expect(isAllowed("other@example.com", list)).toBe(false);
		expect(isAllowed("member@example.com.evil", list)).toBe(false);
		expect(isAllowed("member@example.com", [])).toBe(false);
	});
});
