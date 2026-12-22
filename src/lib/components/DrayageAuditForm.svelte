<script lang="ts">
  import { getLocale } from '$lib/paraglide/runtime';
  import * as m from '$lib/paraglide/messages';
  import { PUBLIC_TURNSTILE_SITE_KEY } from '$env/static/public';
  import {
    CheckCircle2,
    ArrowRight,
    ShieldCheck,
    AlertCircle,
    PhoneCall,
    Mail,
    MapPin
  } from 'lucide-svelte';

  let { selectedFleet = '10-25' }: { selectedFleet?: '10-25' | '26-80' | '80+' | 'forwarder' } = $props();

  let name = $state('');
  let company = $state('');
  let email = $state('');
  let phoneWhatsapp = $state('');
  let fleetSize = $derived<'10-25' | '26-80' | '80+' | 'forwarder'>(selectedFleet);
  let primaryPorts = $state('');
  let message = $state('');

  let isSubmitting = $state(false);
  let submitted = $state(false);
  let errorMessage = $state('');
  let leadReference = $state('');

  let turnstileToken = $state('');
  let turnstileWidgetId = $state<string | null>(null);

  const currentLocale = $derived(getLocale() === 'vi' ? 'vi' : 'en');
  const TURNSTILE_SITE_KEY = PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAEupJJ86ZezMI0Nf';

  function resetTurnstile() {
    turnstileToken = '';
    if (typeof window !== 'undefined' && (window as any).turnstile && turnstileWidgetId) {
      try {
        (window as any).turnstile.reset(turnstileWidgetId);
      } catch (err) {
        console.debug('Turnstile reset error:', err);
      }
    }
  }

  function loadTurnstile(): Promise<void> {
    if (typeof window === 'undefined') return Promise.resolve();
    if ((window as any).turnstile) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src*="turnstile/v0/api.js"]');
      if (existing) {
        if ((window as any).turnstile) return resolve();
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', reject);
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function turnstileAction(node: HTMLElement) {
    let isDestroyed = false;
    let loadTriggered = false;
    let widgetId: string | null = null;
    let observer: IntersectionObserver | null = null;
    const observeTarget = node.closest('section') ?? node.closest('form') ?? node;
    const formTarget = node.closest('form');

    const renderWidget = () => {
      if (isDestroyed) return;
      const turnstile = (window as any).turnstile;
      if (!turnstile) return;

      try {
        widgetId = turnstile.render(node, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: 'light',
          size: 'normal',
          callback: (token: string) => {
            turnstileToken = token;
            errorMessage = '';
          },
          'error-callback': (code: string) => {
            console.warn('[Turnstile Error Callback]:', code);
            turnstileToken = '';
          },
          'expired-callback': () => {
            turnstileToken = '';
            errorMessage = m.drayage_form_err_expired();
          }
        });
        turnstileWidgetId = widgetId;
      } catch (e) {
        console.error('[Turnstile Render Error]:', e);
      }
    };

    const triggerLoad = () => {
      if (isDestroyed || loadTriggered) return;
      loadTriggered = true;
      observer?.disconnect();
      observer = null;
      formTarget?.removeEventListener('focusin', triggerLoad);

      loadTurnstile()
        .then(() => {
          if (!isDestroyed) renderWidget();
        })
        .catch((err) => {
          console.error('[Turnstile Script Load Error]:', err);
        });
    };

    if (typeof window !== 'undefined') {
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              triggerLoad();
            }
          },
          { rootMargin: '300px' }
        );
        observer.observe(observeTarget);
        formTarget?.addEventListener('focusin', triggerLoad, { once: true });
      } else {
        triggerLoad();
      }
    }

    return () => {
      isDestroyed = true;
      turnstileToken = '';
      observer?.disconnect();
      formTarget?.removeEventListener('focusin', triggerLoad);
      if (widgetId && typeof window !== 'undefined' && (window as any).turnstile) {
        try {
          (window as any).turnstile.remove(widgetId);
        } catch {}
      }
    };
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();

    if (!name.trim() || !company.trim() || !email.trim() || !phoneWhatsapp.trim() || !primaryPorts.trim()) {
      errorMessage = m.drayage_form_err_required();
      return;
    }

    if (!turnstileToken) {
      errorMessage = m.drayage_form_err_turnstile();
      return;
    }

    isSubmitting = true;
    errorMessage = '';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          company: company.trim(),
          email: email.trim(),
          phone_whatsapp: phoneWhatsapp.trim(),
          fleet_size: fleetSize,
          primary_ports: primaryPorts.trim(),
          message: message.trim(),
          source: 'drayage-ai-landing',
          locale: currentLocale,
          turnstileToken
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        submitted = true;
        leadReference = data.leadId || 'REQ-' + Date.now();
        turnstileToken = '';
      } else {
        errorMessage = data.error || m.drayage_form_err_generic();
        resetTurnstile();
      }
    } catch (err) {
      console.error('Audit form submission error:', err);
      errorMessage = m.drayage_form_err_network();
    } finally {
      isSubmitting = false;
    }
  }

  function resetForm() {
    submitted = false;
    errorMessage = '';
    name = '';
    company = '';
    email = '';
    phoneWhatsapp = '';
    primaryPorts = '';
    message = '';
  }
</script>

<section
  id="free-audit-form"
  class="relative theme-cobalt-primary dark bg-background text-foreground"
  style="--section-accent:var(--cobalt-accent, #60a5fa)"
>
  <div class="strict-grid relative z-2 py-1gu no-bg-grid">
    <div class="flex flex-col gap-2gu">
      <div class="snap-card free-flow flex flex-col grid-ring bg-background text-foreground p-1gu sm:p-2gu">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Left Column: Audit Value & Privacy Assurances -->
          <div class="lg:col-span-5 flex flex-col gap-5 min-w-0">
            <span class="snap-badge badge-sm font-mono uppercase tracking-widest flex h-1gu items-center shrink-0 max-w-full whitespace-nowrap grid-ring w-fit px-3 text-eyebrow-foreground bg-eyebrow-background self-start">
              {m.drayage_form_eyebrow()}
            </span>

            <h2 class="h3 font-bold tracking-tight text-white">
              {m.drayage_form_heading()}
            </h2>

            <p class="p-md text-muted-foreground leading-relaxed">
              {m.drayage_form_subheading()}
            </p>

            <ul class="flex flex-col gap-3 text-sm text-[#cbd5e1]">
              <li class="flex items-start gap-2.5">
                <CheckCircle2 size={18} class="text-[var(--cb-emerald-500)] shrink-0 mt-0.5" />
                <span>{m.drayage_form_check_1()}</span>
              </li>
              <li class="flex items-start gap-2.5">
                <CheckCircle2 size={18} class="text-[var(--cb-emerald-500)] shrink-0 mt-0.5" />
                <span>{m.drayage_form_check_2()}</span>
              </li>
              <li class="flex items-start gap-2.5">
                <CheckCircle2 size={18} class="text-[var(--cb-emerald-500)] shrink-0 mt-0.5" />
                <span>{m.drayage_form_check_3()}</span>
              </li>
            </ul>

            <div class="pt-4 mt-2 border-t border-[rgba(74,144,226,0.25)] flex flex-col gap-2.5 font-mono text-xs text-[#cbd5e1]">
              <a
                href="tel:+84932640968"
                class="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <PhoneCall size={14} class="text-[#60a5fa] shrink-0" />
                <span>{m.drayage_contact_hotline_label()}: +84 932 640 968</span>
              </a>
              <a
                href="mailto:contact@creditbirdtech.com"
                class="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <Mail size={14} class="text-[#60a5fa] shrink-0" />
                <span>contact@creditbirdtech.com</span>
              </a>
              <div class="flex items-start gap-2 text-[#94a3b8]">
                <MapPin size={14} class="text-[#60a5fa] shrink-0 mt-0.5" />
                <span>{m.drayage_contact_address()}</span>
              </div>
            </div>
          </div>

          <!-- Right Column: Single Conversion Form -->
          <div class="lg:col-span-7 min-w-0">
            <div class="bg-white text-[#090e1f] border border-[#cbd5e1] rounded-lg p-5 sm:p-7 shadow-lg">
              {#if !submitted}
                <form onsubmit={handleSubmit} class="flex flex-col gap-4 font-sans text-sm">
                  {#if errorMessage}
                    <div class="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                      <AlertCircle size={16} class="shrink-0 text-red-500 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  {/if}

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label for="audit-name" class="block font-mono text-xs text-[#475569] mb-1.5 font-semibold uppercase">
                        {m.drayage_form_name_label()} <span class="text-red-500">*</span>
                      </label>
                      <input
                        id="audit-name"
                        name="name"
                        type="text"
                        bind:value={name}
                        required
                        placeholder={m.drayage_form_name_placeholder()}
                        class="w-full h-10 px-3 rounded bg-[#f8fafc] border border-[#cbd5e1] text-[#090e1f] focus:outline-none focus:border-[var(--cb-cobalt-500)] focus:bg-white text-sm"
                      />
                    </div>

                    <div>
                      <label for="audit-company" class="block font-mono text-xs text-[#475569] mb-1.5 font-semibold uppercase">
                        {m.drayage_form_company_label()} <span class="text-red-500">*</span>
                      </label>
                      <input
                        id="audit-company"
                        name="company"
                        type="text"
                        bind:value={company}
                        required
                        placeholder={m.drayage_form_company_placeholder()}
                        class="w-full h-10 px-3 rounded bg-[#f8fafc] border border-[#cbd5e1] text-[#090e1f] focus:outline-none focus:border-[var(--cb-cobalt-500)] focus:bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label for="audit-email" class="block font-mono text-xs text-[#475569] mb-1.5 font-semibold uppercase">
                        {m.drayage_form_email_label()} <span class="text-red-500">*</span>
                      </label>
                      <input
                        id="audit-email"
                        name="email"
                        type="email"
                        bind:value={email}
                        required
                        placeholder={m.drayage_form_email_placeholder()}
                        class="w-full h-10 px-3 rounded bg-[#f8fafc] border border-[#cbd5e1] text-[#090e1f] focus:outline-none focus:border-[var(--cb-cobalt-500)] focus:bg-white text-sm"
                      />
                    </div>

                    <div>
                      <label for="audit-phone" class="block font-mono text-xs text-[#475569] mb-1.5 font-semibold uppercase">
                        {m.drayage_form_phone_label()} <span class="text-red-500">*</span>
                      </label>
                      <input
                        id="audit-phone"
                        name="phone_whatsapp"
                        type="tel"
                        bind:value={phoneWhatsapp}
                        required
                        placeholder={m.drayage_form_phone_placeholder()}
                        class="w-full h-10 px-3 rounded bg-[#f8fafc] border border-[#cbd5e1] text-[#090e1f] focus:outline-none focus:border-[var(--cb-cobalt-500)] focus:bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label for="audit-fleet" class="block font-mono text-xs text-[#475569] mb-1.5 font-semibold uppercase">
                        {m.drayage_form_fleet_label()} <span class="text-red-500">*</span>
                      </label>
                      <select
                        id="audit-fleet"
                        name="fleet_size"
                        bind:value={fleetSize}
                        class="w-full h-10 px-3 rounded bg-[#f8fafc] border border-[#cbd5e1] text-[#090e1f] focus:outline-none focus:border-[var(--cb-cobalt-500)] focus:bg-white text-sm"
                      >
                        <option value="10-25">{m.drayage_form_fleet_10_25()}</option>
                        <option value="26-80">{m.drayage_form_fleet_26_80()}</option>
                        <option value="80+">{m.drayage_form_fleet_80_plus()}</option>
                        <option value="forwarder">{m.drayage_form_fleet_forwarder()}</option>
                      </select>
                    </div>

                    <div>
                      <label for="audit-ports" class="block font-mono text-xs text-[#475569] mb-1.5 font-semibold uppercase">
                        {m.drayage_form_ports_label()} <span class="text-red-500">*</span>
                      </label>
                      <input
                        id="audit-ports"
                        name="primary_ports"
                        type="text"
                        bind:value={primaryPorts}
                        required
                        placeholder={m.drayage_form_ports_placeholder()}
                        class="w-full h-10 px-3 rounded bg-[#f8fafc] border border-[#cbd5e1] text-[#090e1f] focus:outline-none focus:border-[var(--cb-cobalt-500)] focus:bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label for="audit-message" class="block font-mono text-xs text-[#475569] mb-1.5 font-semibold uppercase">
                      {m.drayage_form_message_label()}
                    </label>
                    <textarea
                      id="audit-message"
                      name="message"
                      bind:value={message}
                      rows="3"
                      placeholder={m.drayage_form_message_placeholder()}
                      class="w-full p-2.5 rounded bg-[#f8fafc] border border-[#cbd5e1] text-[#090e1f] focus:outline-none focus:border-[var(--cb-cobalt-500)] focus:bg-white text-sm"
                    ></textarea>
                  </div>

                  <!-- Cloudflare Turnstile Verification -->
                  <div class="flex items-center justify-center py-1 min-h-[65px] overflow-x-auto max-w-full">
                    <div {@attach turnstileAction}></div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    class="btn-cta-primary w-full !h-12 text-xs cursor-pointer flex items-center justify-center gap-2"
                  >
                    {#if isSubmitting}
                      <span>{m.drayage_form_submitting()}</span>
                    {:else}
                      <span>{m.drayage_form_submit()}</span>
                      <ArrowRight size={15} class="shrink-0" />
                    {/if}
                  </button>

                  <div class="flex items-start gap-2 text-xs text-[#475569] pt-1">
                    <ShieldCheck size={15} class="text-[var(--cb-emerald-500)] shrink-0 mt-0.5" />
                    <span class="leading-relaxed">{m.drayage_form_micro_trust()}</span>
                  </div>
                </form>
              {:else}
                <!-- Submission Confirmation -->
                <div class="py-6 px-2 text-center flex flex-col items-center gap-4">
                  <div class="w-14 h-14 rounded-full bg-[rgba(16,185,129,0.15)] text-[var(--cb-emerald-500)] flex items-center justify-center">
                    <CheckCircle2 size={32} class="shrink-0" />
                  </div>
                  <h3 class="text-2xl font-bold text-[#090e1f]">
                    {m.drayage_form_success_title()}
                  </h3>
                  <p class="text-sm text-[#475569] max-w-md leading-relaxed">
                    {m.drayage_form_success_desc()}
                  </p>
                  <div class="p-4 rounded bg-[#f8fafc] border border-[#cbd5e1] font-mono text-xs text-left w-full text-[#1e293b] flex flex-col gap-1.5">
                    <div class="text-[var(--cb-cobalt-600)] font-bold">
                      {m.drayage_form_success_ref()} {leadReference}
                    </div>
                    <div>{m.drayage_form_name_label()}: <span class="font-semibold text-[#090e1f]">{name}</span></div>
                    <div>{m.drayage_form_company_label()}: <span class="font-semibold text-[#090e1f]">{company}</span></div>
                    <div>{m.drayage_form_fleet_label()}: <span class="font-semibold text-[#090e1f]">{fleetSize}</span></div>
                    <div>{m.drayage_form_ports_label()}: <span class="font-semibold text-[#090e1f]">{primaryPorts}</span></div>
                  </div>
                  <button
                    type="button"
                    onclick={resetForm}
                    class="btn-cta-outline !h-10 text-xs px-5"
                  >
                    {m.drayage_form_success_again()}
                  </button>
                </div>
              {/if}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
