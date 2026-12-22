import type { Handle } from '@sveltejs/kit';
import { getTextDirection } from '$lib/paraglide/runtime';
import { paraglideMiddleware } from '$lib/paraglide/server';

const DRAYAGE_PATH = '/drayage-ai';
const LOCALE_COOKIE = 'PARAGLIDE_LOCALE';
const LOCALE_COOKIE_MAX_AGE = 34560000;

function isUnprefixedDrayagePath(pathname: string): boolean {
	const normalized = pathname.replace(/\/+$/, '') || '/';
	return normalized === DRAYAGE_PATH;
}

const handleParaglide: Handle = async ({ event, resolve }) => {
	const url = new URL(event.request.url);
	let effectiveRequestUrl: URL | undefined;
	let setCookieLocale: 'en' | 'vi' | undefined;

	if (isUnprefixedDrayagePath(url.pathname)) {
		const langParam = url.searchParams.get('lang')?.toLowerCase();
		const cookieLocale = event.cookies.get(LOCALE_COOKIE);

		if (langParam === 'vi') {
			setCookieLocale = 'vi';
		} else if (langParam === 'en') {
			setCookieLocale = 'en';
			effectiveRequestUrl = new URL(`/en${DRAYAGE_PATH}${url.search}`, url.origin);
		} else if (cookieLocale !== 'vi') {
			// Default /drayage-ai to English for global UAE/US/EU traffic while keeping baseLocale = 'vi'
			effectiveRequestUrl = new URL(`/en${DRAYAGE_PATH}${url.search}`, url.origin);
		}
	}

	const response = await paraglideMiddleware(
		event.request,
		({ request, locale }) => {
			event.request = request;

			return resolve(event, {
				transformPageChunk: ({ html }) =>
					html
						.replace('%paraglide.lang%', locale)
						.replace('%paraglide.dir%', getTextDirection(locale))
			});
		},
		effectiveRequestUrl ? { effectiveRequestUrl } : undefined
	);

	if (setCookieLocale) {
		const isHttps =
			url.protocol === 'https:' ||
			event.request.headers.get('x-forwarded-proto')?.split(',')[0].trim() === 'https';
		const secureFlag = isHttps ? '; Secure' : '';
		const headers = new Headers(response.headers);
		headers.append(
			'set-cookie',
			`${LOCALE_COOKIE}=${setCookieLocale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secureFlag}`
		);
		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers
		});
	}

	return response;
};

export const handle: Handle = handleParaglide;
