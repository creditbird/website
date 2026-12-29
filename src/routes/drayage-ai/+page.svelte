<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import DemoModal from '$lib/components/DemoModal.svelte';
  import SeoHead from '$lib/components/SeoHead.svelte';
  import BlueprintSubpageHero from '$lib/components/BlueprintSubpageHero.svelte';
  import BlueprintMetricsBar from '$lib/components/BlueprintMetricsBar.svelte';
  import BlueprintGridSection from '$lib/components/BlueprintGridSection.svelte';
  import BlueprintCtaSection from '$lib/components/BlueprintCtaSection.svelte';
  import DrayageWorkflowDemo from '$lib/components/DrayageWorkflowDemo.svelte';
  import DrayageAuditForm from '$lib/components/DrayageAuditForm.svelte';
  import { getLocale } from '$lib/paraglide/runtime';
  import * as m from '$lib/paraglide/messages';
  import {
    Container,
    Clock,
    Users,
    AlertTriangle,
    MessageSquare,
    ShieldAlert,
    FileSpreadsheet,
    Lock,
    FileSearch,
    Truck,
    Layers,
    CheckCircle2,
    ArrowRight,
    Globe,
    HelpCircle
  } from 'lucide-svelte';

  let isDemoOpen = $state(false);
  let selectedFleet = $state<'10-25' | '26-80' | '80+' | 'forwarder'>('10-25');

  const currentLocale = $derived(getLocale());
  const isVi = $derived(currentLocale === 'vi');

  function openDemo() {
    isDemoOpen = true;
  }

  function closeDemo() {
    isDemoOpen = false;
  }

  function scrollToAuditForm(fleet?: '10-25' | '26-80' | '80+' | 'forwarder') {
    if (fleet) {
      selectedFleet = fleet;
    }
    if (typeof document !== 'undefined') {
      document.getElementById('free-audit-form')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function setLocaleCookie(loc: 'en' | 'vi') {
    if (typeof document !== 'undefined') {
      const secureFlag = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `PARAGLIDE_LOCALE=${loc}; path=/; max-age=34560000; SameSite=Lax${secureFlag}`;
    }
  }

  const proofPills = $derived([
    { id: '01', text: m.drayage_hero_proof_1() },
    { id: '02', text: m.drayage_hero_proof_2() },
    { id: '03', text: m.drayage_hero_proof_3() }
  ]);

  const metrics = $derived([
    {
      label: m.drayage_metric_1_label(),
      value: m.drayage_metric_1_val(),
      sublabel: m.drayage_metric_1_sub(),
      color: '#22439c'
    },
    {
      label: m.drayage_metric_2_label(),
      value: m.drayage_metric_2_val(),
      sublabel: m.drayage_metric_2_sub(),
      color: '#10b981'
    },
    {
      label: m.drayage_metric_3_label(),
      value: m.drayage_metric_3_val(),
      sublabel: m.drayage_metric_3_sub(),
      color: '#22439c'
    },
    {
      label: m.drayage_metric_4_label(),
      value: m.drayage_metric_4_val(),
      sublabel: m.drayage_metric_4_sub(),
      color: '#22439c'
    }
  ]);

  const painItems = $derived([
    {
      id: '01',
      code: m.drayage_pain_1_tag(),
      title: m.drayage_pain_1_title(),
      desc: m.drayage_pain_1_body(),
      icon: Clock,
      tag: isVi ? '2–4 GIỜ / NGÀY' : '2–4 HRS / DAY'
    },
    {
      id: '02',
      code: m.drayage_pain_2_tag(),
      title: m.drayage_pain_2_title(),
      desc: m.drayage_pain_2_body(),
      icon: Users,
      tag: isVi ? 'NGHẼN QUY MÔ' : 'SCALING CEILING'
    },
    {
      id: '03',
      code: m.drayage_pain_3_tag(),
      title: m.drayage_pain_3_title(),
      desc: m.drayage_pain_3_body(),
      icon: AlertTriangle,
      tag: isVi ? 'LƯU BÃI & CÔNG NỢ' : '$150–$400 / DAY D&D'
    }
  ]);

  const solutionItems = $derived([
    {
      id: '01',
      code: '_ZERO DRIVER APP/',
      title: m.drayage_sol_1_title(),
      desc: m.drayage_sol_1_body(),
      icon: MessageSquare,
      tag: 'WHATSAPP · ZALO NATIVE'
    },
    {
      id: '02',
      code: '_ISO 6346 & SEAL GUARD/',
      title: m.drayage_sol_2_title(),
      desc: m.drayage_sol_2_body(),
      icon: ShieldAlert,
      tag: '1-CHAR MISMATCH ALERT'
    },
    {
      id: '03',
      code: '_EXCEL · MAIL · VAULT/',
      title: m.drayage_sol_3_title(),
      desc: m.drayage_sol_3_body(),
      icon: FileSpreadsheet,
      tag: '1-SECOND POD LOOKUP'
    },
    {
      id: '04',
      code: '_BYO-CLOUD PRIVACY/',
      title: m.drayage_sol_4_title(),
      desc: m.drayage_sol_4_body(),
      icon: Lock,
      tag: 'ZERO-RETENTION · NDA'
    }
  ]);

  const rolloutSteps = $derived([
    {
      id: '01',
      code: 'STEP 01 · 48H',
      title: m.drayage_step_1_title(),
      desc: m.drayage_step_1_body(),
      icon: FileSearch,
      tag: isVi ? 'MIỄN PHÍ 0Đ' : '$0 AUDIT',
      linkText: m.drayage_steps_cta(),
      linkUrl: '#free-audit-form'
    },
    {
      id: '02',
      code: 'STEP 02 · 14 DAYS',
      title: m.drayage_step_2_title(),
      desc: m.drayage_step_2_body(),
      icon: Truck,
      tag: isVi ? 'KHẤU TRỪ 100%' : '100% CREDITED',
      linkText: m.drayage_price_1_cta(),
      linkUrl: '#free-audit-form'
    },
    {
      id: '03',
      code: 'STEP 03 · 2–4 WEEKS',
      title: m.drayage_step_3_title(),
      desc: m.drayage_step_3_body(),
      icon: Layers,
      tag: 'BYO-CLOUD + SLA',
      linkText: m.drayage_price_2_cta(),
      linkUrl: '#free-audit-form'
    }
  ]);

  const pricingTiers = $derived([
    {
      id: 'stage-0',
      stage: m.drayage_price_0_stage(),
      badge: '',
      highlighted: false,
      title: m.drayage_price_0_title(),
      amount: m.drayage_price_0_amount(),
      note: m.drayage_price_0_note(),
      bullets: [
        m.drayage_price_0_b1(),
        m.drayage_price_0_b2(),
        m.drayage_price_0_b3(),
        m.drayage_price_0_b4()
      ],
      cta: m.drayage_price_0_cta(),
      fleetDefault: '10-25' as const
    },
    {
      id: 'stage-1',
      stage: m.drayage_price_1_stage(),
      badge: m.drayage_price_1_badge(),
      highlighted: true,
      title: m.drayage_price_1_title(),
      amount: m.drayage_price_1_amount(),
      note: m.drayage_price_1_note(),
      bullets: [
        m.drayage_price_1_b1(),
        m.drayage_price_1_b2(),
        m.drayage_price_1_b3(),
        m.drayage_price_1_b4()
      ],
      cta: m.drayage_price_1_cta(),
      fleetDefault: '10-25' as const
    },
    {
      id: 'stage-2',
      stage: m.drayage_price_2_stage(),
      badge: '',
      highlighted: false,
      title: m.drayage_price_2_title(),
      amount: m.drayage_price_2_amount(),
      note: m.drayage_price_2_note(),
      bullets: [
        m.drayage_price_2_b1(),
        m.drayage_price_2_b2(),
        m.drayage_price_2_b3(),
        m.drayage_price_2_b4()
      ],
      cta: m.drayage_price_2_cta(),
      fleetDefault: '26-80' as const
    }
  ]);

  const faqs = $derived([
    { num: '01', q: m.drayage_faq_1_q(), a: m.drayage_faq_1_a() },
    { num: '02', q: m.drayage_faq_2_q(), a: m.drayage_faq_2_a() },
    { num: '03', q: m.drayage_faq_3_q(), a: m.drayage_faq_3_a() }
  ]);

  const breadcrumbs = $derived([
    { name: m.nav_home(), path: '/' },
    { name: 'Drayage AI', path: '/drayage-ai' }
  ]);

  const drayageJsonLd = $derived([
    {
      '@type': 'Service',
      '@id': 'https://creditbirdtech.com/drayage-ai#service',
      name: m.drayage_meta_title(),
      serviceType: 'Container Drayage Dispatch & Document OCR Automation',
      provider: { '@id': 'https://creditbirdtech.com/#organization' },
      areaServed: ['UAE', 'US', 'UK', 'EU', 'VN', 'SG'],
      inLanguage: currentLocale,
      url: 'https://creditbirdtech.com/drayage-ai',
      description: m.drayage_meta_desc()
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://creditbirdtech.com/drayage-ai#faq',
      inLanguage: currentLocale,
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a
        }
      }))
    }
  ]);
</script>

<SeoHead
  title={m.drayage_meta_title()}
  description={m.drayage_meta_desc()}
  keywords={m.drayage_meta_keywords()}
  {breadcrumbs}
  jsonLdCustom={drayageJsonLd}
/>

<div class="min-h-screen flex flex-col bg-white text-[#090e1f] font-sans selection:bg-[var(--cb-azure-500)]/20 selection:text-[#090e1f]">
  <Navbar onOpenDemo={openDemo} />

  <main class="flex-1">
    <!-- 1. Hero Section (Dark Cyanotype Cobalt Substrate) -->
    <BlueprintSubpageHero
      eyebrow={`_${m.drayage_hero_eyebrow()}/`}
      eyebrowIcon={Container}
      specBadge={m.drayage_hero_spec()}
      title={m.drayage_hero_h1()}
      description={m.drayage_hero_sub()}
      primaryBtnText={m.drayage_hero_cta_primary()}
      primaryBtnHref="#free-audit-form"
      primaryBtnIcon={ArrowRight}
      secondaryBtnText={m.drayage_hero_cta_secondary()}
      secondaryBtnHref="#workflow-demo"
    >
      {#snippet headerAction()}
        <div
          class="inline-flex items-center gap-1 p-1 bg-[#101e44] border border-[rgba(74,144,226,0.4)] rounded font-mono text-xs"
          role="group"
          aria-label={m.drayage_lang_toggle_label()}
        >
          <Globe size={13} class="text-[#60a5fa] shrink-0 mx-1" />
          <a
            href="/drayage-ai?lang=en"
            data-sveltekit-reload
            onclick={() => setLocaleCookie('en')}
            class="px-2.5 py-1 rounded transition-colors {!isVi
              ? 'bg-[#3287ff] text-white font-bold'
              : 'text-[#cbd5e1] hover:text-white'}"
            aria-current={!isVi ? 'true' : undefined}
          >
            EN
          </a>
          <span class="text-[rgba(74,144,226,0.5)] select-none">|</span>
          <a
            href="/drayage-ai?lang=vi"
            data-sveltekit-reload
            onclick={() => setLocaleCookie('vi')}
            class="px-2.5 py-1 rounded transition-colors {isVi
              ? 'bg-[#3287ff] text-white font-bold'
              : 'text-[#cbd5e1] hover:text-white'}"
            aria-current={isVi ? 'true' : undefined}
          >
            VI
          </a>
        </div>
      {/snippet}

      <!-- 3 Proof Pills aligned strictly to 32px grid -->
      <div class="free-flow grid-row [--_cols-md:3] [--_cols-lg:3] [--_col-gap-lg:calc(var(--grid-unit)*1)] grid-row-exact">
        {#each proofPills as pill (pill.id)}
          <div
            data-auto-snap="true"
            class="snap-group-item free-flow flex items-center gap-3 grid-ring bg-[#101e44] text-[#e2e8f0] p-1gu"
          >
            <CheckCircle2 size={18} class="text-[var(--cb-emerald-500)] shrink-0" />
            <span class="text-xs sm:text-sm leading-snug text-[#e2e8f0]">
              {pill.text}
            </span>
          </div>
        {/each}
      </div>
    </BlueprintSubpageHero>

    <!-- 2. Telemetry Metrics Bar (Crisp Light Hairline Grid) -->
    <BlueprintMetricsBar
      eyebrow={m.drayage_metrics_eyebrow()}
      title={m.drayage_metrics_title()}
      theme="light"
      {metrics}
    />

    <!-- 3. Interactive Stress-Test Sandbox & 60s Video Demo (Dark Cyanotype Full-Width Strict 32px Grid) -->
    <section
      id="workflow-demo"
      class="relative theme-cobalt-primary dark bg-background text-foreground"
      style="--section-accent:var(--cobalt-accent, #60a5fa)"
    >
      <div class="strict-grid relative z-2 py-1gu">
        <div class="flex flex-col gap-2gu">
          <div class="snap-card free-flow flex flex-col grid-ring bg-background text-foreground px-1gu py-1gu sm:p-2gu">
            <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-1gu">
              <div class="flex flex-col gap-3 max-w-40gu">
                <span class="snap-badge badge-sm font-mono uppercase tracking-widest flex h-1gu items-center shrink-0 max-w-full whitespace-nowrap grid-ring w-fit px-3 text-eyebrow-foreground bg-eyebrow-background self-start">
                  {m.drayage_demo_eyebrow()}
                </span>
                <h2 class="h3 font-bold tracking-tight text-foreground">
                  {m.drayage_demo_title()}
                </h2>
                <p class="p-md text-muted-foreground leading-relaxed">
                  {m.drayage_demo_desc()}
                </p>
              </div>
              <div class="shrink-0">
                <a
                  href="#free-audit-form"
                  class="inline-flex items-center gap-2 font-mono text-xs font-semibold hover:underline"
                  style="color:var(--section-accent)"
                >
                  <span>{m.drayage_demo_cta()}</span>
                  <ArrowRight size={13} class="shrink-0" />
                </a>
              </div>
            </div>
          </div>

          <div class="snap-card sandbox-snap-card free-flow flex flex-col grid-ring bg-[#0a1329] text-[#e2e8f0]">
            <DrayageWorkflowDemo />
          </div>
        </div>
      </div>
    </section>

    <!-- 4. 3 Pain Layers (Crisp Light Blueprint) -->
    <BlueprintGridSection
      id="hidden-cost"
      theme="light"
      eyebrow={m.drayage_pain_eyebrow()}
      title={m.drayage_pain_title()}
      columns={3}
      items={painItems}
    />

    <!-- 5. 4 Solution Pillars (Dark Cyanotype Blueprint) -->
    <BlueprintGridSection
      id="capabilities"
      theme="dark"
      eyebrow={m.drayage_sol_eyebrow()}
      title={m.drayage_sol_title()}
      columns={2}
      items={solutionItems}
    />

    <!-- 6. 3-Step Zero-Regret Rollout (Crisp Light Blueprint) -->
    <BlueprintGridSection
      id="rollout"
      theme="light"
      eyebrow={m.drayage_steps_eyebrow()}
      title={m.drayage_steps_title()}
      columns={3}
      items={rolloutSteps}
    />

    <!-- 7. Transparent Value-Based Pricing (Dark Cyanotype Strict 32px Grid) -->
    <section
      id="pricing"
      class="relative theme-cobalt-primary dark bg-background text-foreground"
      style="--section-accent:var(--cobalt-accent, #60a5fa)"
    >
      <div class="strict-grid relative z-2 py-1gu">
        <div class="flex flex-col gap-2gu">
          <div class="snap-card free-flow flex flex-col grid-ring bg-background text-foreground px-1gu py-2gu sm:p-2gu">
            <div class="flex flex-col gap-3 max-w-40gu">
              <span class="snap-badge badge-sm font-mono uppercase tracking-widest flex h-1gu items-center shrink-0 max-w-full whitespace-nowrap grid-ring w-fit px-3 text-eyebrow-foreground bg-eyebrow-background self-start">
                {m.drayage_pricing_eyebrow()}
              </span>
              <h2 class="h3 font-bold tracking-tight text-foreground">
                {m.drayage_pricing_title()}
              </h2>
              <p class="p-md text-muted-foreground leading-relaxed">
                {m.drayage_pricing_sub()}
              </p>
            </div>
          </div>

          <div class="free-flow grid-row [--_cols-md:2] [--_cols-lg:3] [--_col-gap-lg:calc(var(--grid-unit)*2)] grid-row-exact">
            {#each pricingTiers as tier (tier.id)}
              <div
                data-auto-snap="true"
                class="snap-group-item free-flow flex flex-col grid-ring p-1gu justify-between {tier.highlighted
                  ? 'bg-[#1c3575] text-white'
                  : 'bg-background text-foreground'}"
              >
                <div class="flex flex-col gap-4">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="font-mono text-[11px] uppercase tracking-wider text-[#93c5fd] font-semibold">
                      {tier.stage}
                    </span>
                    {#if tier.badge}
                      <span class="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[rgba(50,135,255,0.28)] text-[#bfdbfe] border border-[#60a5fa]">
                        {tier.badge}
                      </span>
                    {/if}
                  </div>

                  <div class="flex flex-col gap-1">
                    <h3 class="font-bold text-lg text-white leading-snug">
                      {tier.title}
                    </h3>
                    <div class="text-2xl sm:text-3xl font-bold font-sans tabular-nums text-[#60a5fa] tracking-tight">
                      {tier.amount}
                    </div>
                    <p class="font-mono text-[11px] text-[#cbd5e1] leading-snug">
                      {tier.note}
                    </p>
                  </div>

                  <ul class="flex flex-col gap-2.5 pt-2 border-t border-[rgba(74,144,226,0.25)] text-sm text-[#e2e8f0]">
                    {#each tier.bullets as bullet (bullet)}
                      <li class="flex items-start gap-2">
                        <CheckCircle2 size={16} class="text-[var(--cb-emerald-500)] shrink-0 mt-0.5" />
                        <span class="leading-snug">{bullet}</span>
                      </li>
                    {/each}
                  </ul>
                </div>

                <div class="pt-4 mt-4 border-t border-[rgba(74,144,226,0.25)]">
                  <button
                    type="button"
                    onclick={() => scrollToAuditForm(tier.fleetDefault)}
                    class="w-full !h-10 text-xs flex items-center justify-center gap-2 {tier.highlighted
                      ? 'btn-cta-primary !bg-[#3287ff] hover:!bg-[#1d65d9]'
                      : 'btn-cta-outline text-white !border-[rgba(74,144,226,0.45)] hover:!bg-white/10'}"
                  >
                    <span>{tier.cta}</span>
                    <ArrowRight size={14} class="shrink-0" />
                  </button>
                </div>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </section>

    <!-- 8. 3 Core Buyer FAQs (Crisp Light Strict 32px Grid) -->
    <section
      id="faq"
      class="relative theme-light bg-[#f8fafc] text-[#090e1f]"
      style="--section-accent:var(--cobalt-accent, #22439c)"
    >
      <div class="strict-grid relative z-2 py-1gu">
        <div class="flex flex-col gap-2gu">
          <div class="snap-card free-flow flex flex-col grid-ring bg-white text-[#090e1f] px-1gu py-2gu sm:p-2gu">
            <div class="flex flex-col gap-3 max-w-40gu">
              <span class="snap-badge badge-sm font-mono uppercase tracking-widest flex h-1gu items-center shrink-0 max-w-full whitespace-nowrap grid-ring w-fit px-3 text-[var(--cb-cobalt-600)] bg-[#edf2ff] border border-[#c2d2fc] self-start">
                {m.drayage_faq_eyebrow()}
              </span>
              <h2 class="h3 font-bold tracking-tight text-[#090e1f]">
                {m.drayage_faq_title()}
              </h2>
            </div>
          </div>

          <div class="free-flow grid-row [--_cols-md:2] [--_cols-lg:3] [--_col-gap-lg:calc(var(--grid-unit)*2)] grid-row-exact">
            {#each faqs as faq (faq.num)}
              <div
                data-auto-snap="true"
                class="snap-group-item free-flow flex flex-col grid-ring bg-white text-[#090e1f] p-1gu gap-3"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono text-xs font-bold text-[var(--cb-cobalt-600)] tabular-nums">
                    FAQ · {faq.num}
                  </span>
                  <HelpCircle size={16} class="text-[var(--cb-cobalt-500)] shrink-0" />
                </div>
                <h3 class="font-bold text-base text-[#090e1f] leading-snug">
                  {faq.q}
                </h3>
                <p class="p-sm text-[#475569] leading-relaxed">
                  {faq.a}
                </p>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </section>

    <!-- 9. Single Conversion Form (#free-audit-form -> POST /api/contact, Dark Cyanotype .no-bg-grid) -->
    <DrayageAuditForm {selectedFleet} />

    <!-- 10. Direct Engineering Line CTA Banner (Crisp Light .no-bg-grid, Formance Parity) -->
    <BlueprintCtaSection
      eyebrow={m.drayage_cta_eyebrow()}
      title={m.drayage_cta_title()}
      description={m.drayage_cta_desc()}
      primaryText={m.drayage_cta_primary()}
      primaryAction={() => scrollToAuditForm()}
      secondaryText={m.drayage_cta_secondary()}
      secondaryHref="tel:+84932640968"
      theme="light"
    />
  </main>

  <Footer onOpenDemo={openDemo} />
  {#if isDemoOpen}
    <DemoModal isOpen={isDemoOpen} onclose={closeDemo} />
  {/if}
</div>

<style>
  @supports (height: calc-size(auto, size)) {
    .sandbox-snap-card {
      --_card-h: calc-size(auto, round(up, size, var(--grid-unit-base, var(--grid-unit, 32px))));
      --_card-mh: calc-size(auto, round(up, size, var(--grid-unit-base, var(--grid-unit, 32px))));
    }
  }
</style>
