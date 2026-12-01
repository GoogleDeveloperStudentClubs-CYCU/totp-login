import { useEffect, useState } from "react";

export type Me = { email: string; name: string; picture: string };

/** status 為 null 表示載入中，0 表示網路錯誤 */
export function useFetch<T>(url: string) {
	const [state, setState] = useState<{ status: number | null; data: Partial<T> & { error?: string } }>({
		status: null,
		data: {},
	});

	useEffect(() => {
		let alive = true;
		fetch(url)
			.then(async (res) => {
				const data = await res.json().catch(() => ({}));
				if (alive) setState({ status: res.status, data });
			})
			.catch(() => alive && setState({ status: 0, data: {} }));
		return () => {
			alive = false;
		};
	}, [url]);

	return state;
}
