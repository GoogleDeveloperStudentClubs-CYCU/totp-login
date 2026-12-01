import { Link } from "react-router";
import { MessageCard, buttonPrimary } from "../components/Layout";

export default function NotFound() {
	return (
		<MessageCard icon="🧭" title="找不到這個頁面">
			<p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">網址可能有誤，或頁面已經移除。</p>
			<div className="mt-8 w-full">
				<Link to="/" className={buttonPrimary}>
					回首頁
				</Link>
			</div>
		</MessageCard>
	);
}
