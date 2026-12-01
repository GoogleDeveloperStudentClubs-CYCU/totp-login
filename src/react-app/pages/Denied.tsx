import { Navigate } from "react-router";
import { MessageCard, buttonPrimary, buttonSecondary } from "../components/Layout";
import { ISSUE_URL } from "../config";
import { useFetch, type Me } from "../hooks/useFetch";

export default function Denied() {
	const me = useFetch<Me>("/api/me");
	if (me.status === 200) return <Navigate to="/code" replace />;

	return (
		<MessageCard icon="🔒" title="此帳號沒有使用權限">
			<p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
				你登入的 Google 帳號不在幹部白名單內。如需使用，請到 GitHub 提出申請。
			</p>
			{me.data.email && (
				<p className="mt-4 rounded-full bg-slate-100 px-4 py-1.5 font-mono text-sm break-all dark:bg-zinc-800">
					{me.data.email}
				</p>
			)}
			<div className="mt-8 flex w-full flex-col gap-3">
				<a href={ISSUE_URL} target="_blank" rel="noopener noreferrer" className={buttonPrimary}>
					到 GitHub 申請
				</a>
				<a href="/api/auth/login" className={buttonSecondary}>
					換個帳號登入
				</a>
			</div>
		</MessageCard>
	);
}
