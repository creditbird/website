import { env } from '$env/dynamic/private';

interface TurnstileVerifyResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
  messages?: string[];
}

export type TurnstileLocale = 'en' | 'vi';

const TURNSTILE_ERRORS: Record<TurnstileLocale, {
  missingToken: string;
  missingSecret: string;
  httpError: string;
  verifyFailed: string;
  networkError: string;
}> = {
  vi: {
    missingToken: 'Vui lòng hoàn tất xác minh bảo mật Cloudflare Turnstile trước khi gửi yêu cầu.',
    missingSecret: 'Hệ thống xác minh bảo mật tạm thời chưa sẵn sàng. Quý khách vui lòng liên hệ trực tiếp hotline +84 932 640 968.',
    httpError: 'Máy chủ xác minh Cloudflare phản hồi không hợp lệ. Quý khách vui lòng thử lại sau giây lát.',
    verifyFailed: 'Xác minh người thật không thành công hoặc phiên bảo mật đã hết hạn. Vui lòng thử lại.',
    networkError: 'Không thể kết nối đến máy chủ bảo mật Cloudflare để xác minh.'
  },
  en: {
    missingToken: 'Please complete the Cloudflare Turnstile security check before submitting.',
    missingSecret: 'Security verification is temporarily unavailable. Please reach us directly at contact@creditbirdtech.com or +84 932 640 968.',
    httpError: 'Security verification service returned an unexpected response. Please try again shortly.',
    verifyFailed: 'Human verification failed or expired. Please complete the check again.',
    networkError: 'Unable to reach Cloudflare security verification service. Please try again.'
  }
};

/**
 * Xác thực token Cloudflare Turnstile gửi từ client (fail-closed khi thiếu secret key)
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string,
  locale: TurnstileLocale = 'vi'
): Promise<{ success: boolean; error?: string }> {
  const copy = TURNSTILE_ERRORS[locale === 'en' ? 'en' : 'vi'];

  if (!token || typeof token !== 'string' || token.trim() === '') {
    return {
      success: false,
      error: copy.missingToken
    };
  }

  const secretKey = (env.CF_TURNSTILE_SECRET_KEY || process.env.CF_TURNSTILE_SECRET_KEY || '').trim();
  if (!secretKey) {
    console.error('[Cloudflare Turnstile] CF_TURNSTILE_SECRET_KEY is not configured in environment. Failing closed.');
    return {
      success: false,
      error: copy.missingSecret
    };
  }

  try {
    const formData = new FormData();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (remoteIp) {
      formData.append('remoteip', remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData
    });

    if (!res.ok) {
      console.error('[Cloudflare Turnstile] Siteverify HTTP error:', res.status, res.statusText);
      return {
        success: false,
        error: copy.httpError
      };
    }

    const data = (await res.json()) as TurnstileVerifyResponse;

    if (!data.success) {
      console.warn('[Cloudflare Turnstile Verification Failed]:', data['error-codes'] || data);
      return {
        success: false,
        error: copy.verifyFailed
      };
    }

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[Cloudflare Turnstile Exception]:', message);
    return {
      success: false,
      error: copy.networkError
    };
  }
}
