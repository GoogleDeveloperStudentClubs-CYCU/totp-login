import type { Me } from "../hooks/useFetch";

export function UserBadge({ user, onLogout }: { user: Partial<Me>; onLogout: () => void }) {
	return (
		<div className="flex items-center gap-3">
			{user.picture ? (
				<img src={user.picture} alt="" width={40} height={40} referrerPolicy="no-referrer" className="size-10 rounded-full" />
			) : (
				<span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-g-blue font-medium text-white">
					{(user.name || user.email || "?").charAt(0).toUpperCase()}
				</span>
			)}
			<div className="min-w-0 flex-1">
				<p className="truncate text-sm font-medium">{user.name || "—"}</p>
				<p className="truncate text-xs text-slate-600 dark:text-zinc-400">{user.email}</p>
			</div>
			<button
				type="button"
				onClick={onLogout}
				className="shrink-0 rounded-full px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-300 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-800"
			>
				登出
			</button>
		</div>
	);
}
