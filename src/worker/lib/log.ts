export type LogEvent = "login" | "denied" | "code_issued" | "logout";

export function log(event: LogEvent, email: string, req: Request) {
	const now = new Date();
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
