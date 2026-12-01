// 使用紀錄：單行 JSON 到 Workers Logs。要改送其他地方只改這個檔案。
export type LogEvent = "login" | "denied" | "code_issued" | "logout";

export function log(event: LogEvent, email: string, req: Request) {
	const now = new Date();
	// sv-SE 格式為 "YYYY-MM-DD HH:mm:ss"，轉成 ISO 樣式並標上 +08:00
	const taipei = now.toLocaleString("sv-SE", { timeZone: "Asia/Taipei" }).replace(" ", "T") + "+08:00";
	console.log(
		JSON.stringify({
			event,
			time: now.toISOString(),
			timeTaipei: taipei,
			email,
			country: (req.cf?.country as string | undefined) ?? null,
		}),
	);
}
