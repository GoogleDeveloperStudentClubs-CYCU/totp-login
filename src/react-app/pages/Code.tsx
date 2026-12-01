import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { CodeDisplay } from "../components/CodeDisplay";
import { Layout, buttonPrimary, buttonSecondary } from "../components/Layout";
import { Toast, type ToastMsg } from "../components/Toast";
import { UserBadge } from "../components/UserBadge";
import { TARGET_ACCOUNT } from "../config";
import { useFetch, type Me } from "../hooks/useFetch";

const PERIOD = 30;
/** 自動更新上限，超過就暫停，避免頁面掛著不關 */
const AUTO_REFRESH_MS = 5 * 60_000;

type CodeData = { code: string; expiresAt: number };
type Phase = "idle" | "active" | "paused";

export default function Code() {
	const navigate = useNavigate();
	const me = useFetch<Me>("/api/me");
	const [data, setData] = useState<CodeData | null>(null);
	const [phase, setPhase] = useState<Phase>("idle");
	const [now, setNow] = useState(() => Date.now());
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [toast, setToast] = useState<ToastMsg>(null);
	const dataRef = useRef<CodeData | null>(null);
	const fetching = useRef(false);
	const startedAt = useRef(0);

	useEffect(() => {
		if (me.status === 401) navigate("/", { replace: true });
		if (me.status === 403) navigate("/denied", { replace: true });
	}, [me.status, navigate]);

	const showToast = (text: string) => setToast({ text, id: Date.now() });
	useEffect(() => {
		if (!toast) return;
		const id = setTimeout(() => setToast(null), 2000);
		return () => clearTimeout(id);
	}, [toast]);

	const updateData = (d: CodeData | null) => {
		dataRef.current = d;
		setData(d);
	};

	const fetchCode = useCallback(
		async (manual: boolean) => {
			if (fetching.current) return;
			fetching.current = true;
			setLoading(true);
			try {
				const res = await fetch(`/api/code${manual ? "?manual=1" : ""}`);
				if (res.status === 401) return navigate("/", { replace: true });
				if (res.status === 403) return navigate("/denied", { replace: true });
				const body = await res.json().catch(() => ({}));
				if (!res.ok) throw new Error(body.error ?? "取得驗證碼失敗");
				setError("");
				updateData({ code: body.code, expiresAt: Date.now() + body.remaining * 1000 });
				setNow(Date.now());
			} catch (err) {
				setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "網路連線失敗，請再試一次");
				updateData(null);
				setPhase("idle");
			} finally {
				fetching.current = false;
				setLoading(false);
			}
		},
		[navigate],
	);

	// 每 250ms 更新倒數；週期結束時自動重抓（不寫紀錄），超過 5 分鐘就暫停
	useEffect(() => {
		if (phase !== "active") return;
		const id = setInterval(() => {
			const t = Date.now();
			setNow(t);
			const d = dataRef.current;
			if (!d || t < d.expiresAt || fetching.current) return;
			if (t - startedAt.current >= AUTO_REFRESH_MS) {
				updateData(null);
				setPhase("paused");
			} else {
				void fetchCode(false);
			}
		}, 250);
		return () => clearInterval(id);
	}, [phase, fetchCode]);

	const start = () => {
		startedAt.current = Date.now();
		setPhase("active");
		void fetchCode(true);
	};

	const copy = async () => {
		if (!data) return;
		try {
			await navigator.clipboard.writeText(data.code);
			showToast("已複製驗證碼");
		} catch {
			showToast("無法複製，請手動輸入");
		}
	};

	const logout = async () => {
		await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
		navigate("/", { replace: true });
	};

	const remaining = data ? Math.max(0, Math.ceil((data.expiresAt - now) / 1000)) : PERIOD;

	return (
		<Layout>
			<h1 className="sr-only">取得驗證碼</h1>
			{me.status === 200 ? (
				<UserBadge user={me.data} onLogout={logout} />
			) : (
				<div className="h-10 animate-pulse rounded-full bg-slate-100 dark:bg-zinc-800" aria-hidden="true" />
			)}

			{TARGET_ACCOUNT && (
				<p className="mt-6 rounded-xl bg-g-blue/10 px-4 py-3 text-sm text-slate-700 dark:text-zinc-300">
					此驗證碼用於登入社團帳號
					<span className="mt-0.5 block font-mono font-medium break-all text-slate-900 dark:text-zinc-100">
						{TARGET_ACCOUNT}
					</span>
				</p>
			)}

			<div className="mt-6">
				<CodeDisplay code={data?.code ?? null} remaining={remaining} period={PERIOD} />
			</div>

			<div className="mt-6 flex flex-col gap-3">
				{phase === "active" && data ? (
					<button type="button" onClick={copy} className={buttonPrimary}>
						複製驗證碼
					</button>
				) : (
					<button type="button" onClick={start} disabled={loading} className={buttonPrimary}>
						{loading ? "取得中…" : phase === "paused" ? "已暫停，點擊繼續" : "取得驗證碼"}
					</button>
				)}
				{phase === "paused" && (
					<p className="text-center text-xs text-slate-600 dark:text-zinc-400">自動更新已持續 5 分鐘，為安全起見已暫停。</p>
				)}
				{error && (
					<p role="alert" className="text-center text-sm text-red-600 dark:text-red-400">
						{error}
					</p>
				)}
				{phase === "active" && data && (
					<button type="button" onClick={() => setPhase("idle")} className={buttonSecondary}>
						停止自動更新
					</button>
				)}
			</div>

			<p className="mt-6 text-center text-xs text-slate-600 dark:text-zinc-400">每次取得驗證碼都會被記錄</p>
			<Toast toast={toast} />
		</Layout>
	);
}
