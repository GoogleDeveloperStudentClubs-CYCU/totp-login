import type { ReactNode } from "react";
import { TERMS_URL } from "../config";

export function Layout({ children }: { children: ReactNode }) {
	return (
		<div className="flex min-h-dvh flex-col">
			<div aria-hidden="true" className="flex h-1">
				<span className="flex-1 bg-g-blue" />
				<span className="flex-1 bg-g-red" />
				<span className="flex-1 bg-g-yellow" />
				<span className="flex-1 bg-g-green" />
			</div>
			<main className="flex flex-1 items-center justify-center px-4 py-10">
				<div className="w-full max-w-md animate-fade-up rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8 dark:bg-zinc-900 dark:ring-zinc-800">
					{children}
				</div>
			</main>
			<footer className="pb-6 text-center text-xs text-slate-600 dark:text-zinc-400">
				GDG on Campus CYCU ·{" "}
				<a href={TERMS_URL} className="underline underline-offset-2 hover:text-primary">
					使用條款與隱私
				</a>
			</footer>
		</div>
	);
}

/** 單一訊息頁（404、錯誤、未授權）共用的版面 */
export function MessageCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
	return (
		<Layout>
			<div className="flex flex-col items-center text-center">
				<div className="mb-4 text-5xl" aria-hidden="true">
					{icon}
				</div>
				<h1 className="text-xl font-bold">{title}</h1>
				{children}
			</div>
		</Layout>
	);
}

export const buttonPrimary =
	"inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60";
export const buttonSecondary =
	"inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-medium ring-1 ring-slate-300 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:ring-zinc-700 dark:hover:bg-zinc-800";
