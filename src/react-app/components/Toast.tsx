export type ToastMsg = { text: string; id: number } | null;

// 永遠渲染 aria-live 區域，訊息變動時螢幕閱讀器才會念出
export function Toast({ toast }: { toast: ToastMsg }) {
	return (
		<div aria-live="polite" role="status">
			{toast && (
				<div
					key={toast.id}
					className="fixed bottom-8 left-1/2 z-10 animate-toast rounded-full bg-zinc-900 px-5 py-2.5 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900"
				>
					{toast.text}
				</div>
			)}
		</div>
	);
}
