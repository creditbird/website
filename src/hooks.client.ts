import { getLocale as defaultGetLocale, overwriteGetLocale, toLocale } from '$lib/paraglide/runtime';

const DRAYAGE_PATH = '/drayage-ai';
const LOCALE_COOKIE = 'PARAGLIDE_LOCALE=';
const originalGetLocale = defaultGetLocale;

function readLocaleCookie(): string | undefined {
	if (typeof document === 'undefined') return undefined;
	const match = document.cookie
		.split(';')
		.map((part) => part.trim())
		.find((part) => part.startsWith(LOCALE_COOKIE));
	return match ? match.slice(LOCALE_COOKIE.length) : undefined;
}

// Keep client hydration 100% consistent with SSR EN-default routing on /drayage-ai
overwriteGetLocale(() => {
	if (typeof window !== 'undefined') {
		const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/';
		if (normalizedPath === DRAYAGE_PATH) {
			const langParam = toLocale(new URLSearchParams(window.location.search).get('lang'));
			if (langParam === 'vi' || langParam === 'en') {
				return langParam;
			}
			const cookieLocale = toLocale(readLocaleCookie());
			if (cookieLocale === 'vi') {
				return 'vi';
			}
			return 'en';
		}
	}
	return originalGetLocale();
});
