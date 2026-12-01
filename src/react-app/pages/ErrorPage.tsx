import { Link } from "react-router";
import { MessageCard, buttonPrimary, buttonSecondary } from "../components/Layout";

export default function ErrorPage() {
	return (
		<MessageCard icon="⚠️" title="登入時發生問題">
			<p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
				登入流程逾時或驗證失敗，請重新登入。若問題持續發生，請聯絡技術幹部。
			</p>
			<div className="mt-8 flex w-full flex-col gap-3">
				<a href="/api/auth/login" className={buttonPrimary}>
					重新登入
				</a>
				<Link to="/" className={buttonSecondary}>
					回首頁
				</Link>
			</div>
		</MessageCard>
	);
}
