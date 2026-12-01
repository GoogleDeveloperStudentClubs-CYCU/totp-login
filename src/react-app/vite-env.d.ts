/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** 前端顯示的社團帳號（build 時注入，不進 repo） */
	readonly VITE_TARGET_ACCOUNT?: string;
}
