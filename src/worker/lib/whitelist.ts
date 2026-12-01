import { ALLOWED_EMAILS } from "../config";

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function isAllowed(email: string, list = ALLOWED_EMAILS): boolean {
	const target = normalizeEmail(email);
	return list.some((entry) => normalizeEmail(entry.email) === target);
}
