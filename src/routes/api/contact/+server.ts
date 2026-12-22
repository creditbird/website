import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import fs from 'node:fs';
import path from 'node:path';
import { sendLeadNotificationEmail, type LeadSubmission } from '$lib/server/email';
import { verifyTurnstileToken, type TurnstileLocale } from '$lib/server/turnstile';

const ALLOWED_FLEET_SIZES = new Set(['10-25', '26-80', '80+', 'forwarder']);
const MAX_BODY_BYTES = 16384;
const FIELD_LIMITS = {
  fullName: 150,
  company: 150,
  primaryPorts: 150,
  email: 254,
  phone: 40,
  notes: 2000,
  turnstileToken: 2048
} as const;

const API_MESSAGES: Record<
  TurnstileLocale,
  {
    payloadTooLarge: string;
    invalidJson: string;
    missingBasic: string;
    missingDrayage: string;
    invalidEmail: string;
    invalidFleetSize: string;
    fieldTooLong: string;
    turnstileFallback: string;
    successDefault: string;
    successDrayage: string;
    serverError: string;
  }
> = {
  vi: {
    payloadTooLarge: 'Dữ liệu gửi lên vượt quá giới hạn dung lượng cho phép (tối đa 16KB).',
    invalidJson: 'Dữ liệu gửi lên không đúng định dạng JSON hợp lệ.',
    missingBasic: 'Vui lòng cung cấp đầy đủ họ tên, email và số điện thoại.',
    missingDrayage: 'Vui lòng cung cấp đầy đủ họ tên, tên doanh nghiệp, email, SĐT Zalo/WhatsApp và cụm cảng hoạt động.',
    invalidEmail: 'Địa chỉ email không hợp lệ. Vui lòng kiểm tra lại.',
    invalidFleetSize: 'Quy mô đội xe không hợp lệ. Vui lòng chọn một trong các mức quy mô hiển thị.',
    fieldTooLong: 'Một hoặc nhiều trường thông tin vượt quá độ dài tối đa cho phép. Vui lòng rút gọn và thử lại.',
    turnstileFallback: 'Xác thực bảo mật Turnstile không thành công. Vui lòng thử lại.',
    successDefault:
      'Yêu cầu tư vấn của quý khách đã được lưu trữ thành công. Chuyên viên của CreditBird sẽ liên hệ lại trong ngày làm việc.',
    successDrayage:
      'Đăng ký Test miễn phí 48 giờ đã được ghi nhận. Đội ngũ CreditBird sẽ phản hồi trong vòng 4 giờ làm việc kèm đường dẫn tải lên 5 ảnh mẫu bảo mật.',
    serverError: 'Có lỗi xảy ra khi tiếp nhận thông tin. Quý khách vui lòng gọi trực tiếp hotline +84 932 640 968.'
  },
  en: {
    payloadTooLarge: 'Request payload exceeds the maximum allowed size (16KB).',
    invalidJson: 'Invalid JSON request body.',
    missingBasic: 'Please provide your full name, work email, and phone number.',
    missingDrayage: 'Please fill in your full name, company name, work email, WhatsApp/Zalo number, and primary ports.',
    invalidEmail: 'Please enter a valid work email address.',
    invalidFleetSize: 'Invalid fleet size selection. Please choose one of the listed options.',
    fieldTooLong: 'One or more fields exceed the maximum allowed length. Please shorten your input and try again.',
    turnstileFallback: 'Cloudflare Turnstile verification failed. Please try again.',
    successDefault: 'Your inquiry has been received. A CreditBird specialist will get back to you within one business day.',
    successDrayage:
      'Your Free 48-Hour 5-Photo Accuracy Audit request is confirmed. Our engineering team will reply within 4 business hours with a private upload link.',
    serverError: 'Something went wrong while receiving your request. Please email contact@creditbirdtech.com or call +84 932 640 968.'
  }
};

function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function detectFallbackLocale(request: Request): TurnstileLocale {
  const acceptLang = request.headers.get('accept-language')?.toLowerCase() || '';
  return acceptLang.startsWith('en') ? 'en' : 'vi';
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  let responseLocale: TurnstileLocale = detectFallbackLocale(request);

  try {
    // 0. Chặn payload quá lớn qua Content-Length trước khi đọc body
    const contentLengthHeader = request.headers.get('content-length');
    if (contentLengthHeader) {
      const declaredLength = Number(contentLengthHeader);
      if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
        return json({ success: false, error: API_MESSAGES[responseLocale].payloadTooLarge }, { status: 413 });
      }
    }

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return json({ success: false, error: API_MESSAGES[responseLocale].payloadTooLarge }, { status: 413 });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return json({ success: false, error: API_MESSAGES[responseLocale].invalidJson }, { status: 400 });
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return json({ success: false, error: API_MESSAGES[responseLocale].invalidJson }, { status: 400 });
    }

    const data = parsed as Record<string, unknown>;

    const rawLocale = cleanString(data.locale).toLowerCase();
    responseLocale = rawLocale === 'en' ? 'en' : 'vi';
    const copy = API_MESSAGES[responseLocale];

    // Backward-compatible with DemoModal.svelte + new #free-audit-form schema
    const fullName = cleanString(data.fullName) || cleanString(data.name);
    const email = cleanString(data.email);
    const phone = cleanString(data.phone) || cleanString(data.phone_whatsapp);
    const company = cleanString(data.company);
    const source = cleanString(data.source);
    const fleetSize = cleanString(data.fleet_size);
    const primaryPorts = cleanString(data.primary_ports);
    const rawMessage = cleanString(data.notes) || cleanString(data.message);
    const turnstileToken = cleanString(data.turnstileToken);

    // Áp trần độ dài từng trường dữ liệu
    if (
      fullName.length > FIELD_LIMITS.fullName ||
      company.length > FIELD_LIMITS.company ||
      primaryPorts.length > FIELD_LIMITS.primaryPorts ||
      email.length > FIELD_LIMITS.email ||
      phone.length > FIELD_LIMITS.phone ||
      rawMessage.length > FIELD_LIMITS.notes ||
      turnstileToken.length > FIELD_LIMITS.turnstileToken
    ) {
      return json({ success: false, error: copy.fieldTooLong }, { status: 400 });
    }

    const isDrayageLanding = source === 'drayage-ai-landing' || cleanString(data.useCase) === 'drayage-ai';
    const useCase = cleanString(data.useCase) || (isDrayageLanding ? 'drayage-ai' : 'software');

    if (isDrayageLanding) {
      if (!fullName || !company || !email || !phone || !primaryPorts) {
        return json({ success: false, error: copy.missingDrayage }, { status: 400 });
      }
      if (!ALLOWED_FLEET_SIZES.has(fleetSize)) {
        return json({ success: false, error: copy.invalidFleetSize }, { status: 400 });
      }
    } else if (!fullName || !email || !phone) {
      return json({ success: false, error: copy.missingBasic }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ success: false, error: copy.invalidEmail }, { status: 400 });
    }

    // 1. Xác thực bảo mật Cloudflare Turnstile
    let clientIp: string | undefined;
    try {
      clientIp =
        request.headers.get('cf-connecting-ip') ||
        request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
        getClientAddress();
    } catch {
      clientIp = undefined;
    }

    const turnstileResult = await verifyTurnstileToken(turnstileToken, clientIp, responseLocale);
    if (!turnstileResult.success) {
      return json(
        {
          success: false,
          error: turnstileResult.error || copy.turnstileFallback
        },
        { status: 400 }
      );
    }

    // Ghép metadata từ #free-audit-form gọn vào notes để Email & JSONL log đầy đủ
    const noteLines: string[] = [];
    if (source || rawLocale) {
      noteLines.push(`[Source: ${source || 'website'} | Locale: ${responseLocale}]`);
    }
    if (fleetSize) {
      noteLines.push(`Fleet Size: ${fleetSize}`);
    }
    if (primaryPorts) {
      noteLines.push(`Primary Ports: ${primaryPorts}`);
    }
    if (rawMessage) {
      noteLines.push(rawMessage);
    }

    const submission: LeadSubmission = {
      id: 'REQ-' + Date.now(),
      timestamp: new Date().toISOString(),
      fullName,
      email,
      phone,
      company: company || (responseLocale === 'en' ? 'Not provided' : 'Cá nhân / Chưa cung cấp'),
      useCase,
      notes: noteLines.join('\n')
    };

    console.log('[CreditBird Lead Received]:', JSON.stringify(submission, null, 2));

    // Lưu trữ dự phòng vào file jsonl (khả dụng trong môi trường có local filesystem)
    try {
      if (typeof process !== 'undefined' && process.cwd && typeof fs.appendFileSync === 'function') {
        const dataDir = path.resolve(process.cwd(), '.data');
        if (!fs.existsSync(dataDir)) {
          fs.mkdirSync(dataDir, { recursive: true });
        }
        const filePath = path.join(dataDir, 'inquiries.jsonl');
        fs.appendFileSync(filePath, JSON.stringify(submission) + '\n', 'utf-8');
      }
    } catch (storageErr) {
      console.warn('[CreditBird Lead Storage Notice]: Filesystem write skipped (serverless/edge runtime):', storageErr);
    }

    // Gửi email thông báo qua Resend
    const emailResult = await sendLeadNotificationEmail(submission);
    if (!emailResult.success) {
      console.warn('[CreditBird Lead] Warning: Resend email dispatch failed:', emailResult.error);
    } else {
      console.log('[CreditBird Lead] Resend notification delivered, id:', emailResult.id);
    }

    return json({
      success: true,
      message: isDrayageLanding ? copy.successDrayage : copy.successDefault,
      leadId: submission.id,
      emailSent: emailResult.success
    });
  } catch (error) {
    console.error('[CreditBird Lead API Error]:', error);
    return json(
      { success: false, error: API_MESSAGES[responseLocale].serverError },
      { status: 500 }
    );
  }
};
