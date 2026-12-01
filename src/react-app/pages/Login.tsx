import { Navigate } from "react-router";
import { GoogleButton } from "../components/GoogleButton";
import { Layout } from "../components/Layout";
import { useFetch, type Me } from "../hooks/useFetch";

export default function Login() {
	const me = useFetch<Me>("/api/me");
	if (me.status === 200) return <Navigate to="/code" replace />;

	return (
		<Layout>
			<div className="flex flex-col items-center text-center">
				<img src="/logo.svg" alt="GDG CYCU" width={72} height={72} className="mb-5 size-18" />
				<h1 className="text-2xl font-bold">GDG CYCU 驗證碼工具</h1>
				<p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
					幹部專用。使用個人 Google 帳號登入後，即可取得社團帳號的兩步驟驗證碼。
				</p>
				<div className="mt-8">
					<GoogleButton />
				</div>
			</div>
		</Layout>
	);
}
