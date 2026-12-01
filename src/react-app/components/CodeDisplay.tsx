import { CountdownRing } from "./CountdownRing";

export function CodeDisplay({ code, remaining, period }: { code: string | null; remaining: number; period: number }) {
	return (
		<div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-5 py-6 dark:bg-zinc-950/60">
			<p
				className={`font-mono text-4xl font-medium tracking-wider tabular-nums sm:text-5xl ${code ? "" : "text-slate-400 dark:text-zinc-600"}`}
				aria-label={code ? `驗證碼 ${code.split("").join(" ")}` : "尚未取得驗證碼"}
			>
				{code ? `${code.slice(0, 3)} ${code.slice(3)}` : "––– –––"}
			</p>
			<CountdownRing remaining={code ? remaining : period} period={period} />
		</div>
	);
}
