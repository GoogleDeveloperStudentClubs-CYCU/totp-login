const R = 26;
const C = 2 * Math.PI * R;

export function CountdownRing({ remaining, period }: { remaining: number; period: number }) {
	const urgent = remaining <= 5;
	return (
		<div className="relative size-16 shrink-0" role="img" aria-label={`剩餘 ${remaining} 秒`}>
			<svg viewBox="0 0 64 64" className="size-full -rotate-90">
				<circle cx="32" cy="32" r={R} fill="none" strokeWidth="5" className="stroke-slate-200 dark:stroke-zinc-800" />
				<circle
					cx="32"
					cy="32"
					r={R}
					fill="none"
					strokeWidth="5"
					strokeLinecap="round"
					strokeDasharray={C}
					strokeDashoffset={C * (1 - remaining / period)}
					className={`transition-[stroke-dashoffset,stroke] duration-300 ${urgent ? "stroke-g-red" : "stroke-g-blue"}`}
				/>
			</svg>
			<span
				className={`absolute inset-0 flex items-center justify-center font-mono text-lg font-medium tabular-nums ${urgent ? "text-red-600 dark:text-red-400" : ""}`}
			>
				{remaining}
			</span>
		</div>
	);
}
