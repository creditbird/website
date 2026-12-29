<script lang="ts">
  import { getLocale } from '$lib/paraglide/runtime';
  import * as m from '$lib/paraglide/messages';
  import { validateIso6346 } from '$lib/utils/iso6346';
  import {
    downloadDrayageSandboxXlsx,
    type Case1Decision
  } from '$lib/utils/xlsxExport';
  import {
    Play,
    Layers,
    ShieldAlert,
    ShieldCheck,
    FileSpreadsheet,
    CheckCircle2,
    AlertTriangle,
    Camera,
    RotateCcw,
    Download,
    GitMerge,
    MessageSquare,
    MapPin,
    Stamp,
    PenTool,
    Lock,
    Calendar,
    XCircle
  } from 'lucide-svelte';

  let activeMode = $state<'sandbox' | 'video'>('sandbox');
  let activeCase = $state<1 | 2 | 3>(1);
  let videoUnavailable = $state(false);

  // Case 1 state: Blurry / Backlit Gate Photo
  let case1Decision = $state<Case1Decision>('pending');

  // Case 2 state: Multi-Day Split Docs + Live ISO 6346 Validator
  let case2Merged = $state(false);
  let isoInput = $state('SPDU4829108');

  // Case 3 state: GCC Bilingual Arabic/EN POD + WhatsApp 1-Tap Confirm
  let case3Confirmed = $state(false);
  let case3ConfirmedAt = $state<string | null>(null);
  let case3AuditHash = $state<string | null>(null);

  // Export bar feedback
  let lastExportBytes = $state<number | null>(null);

  const currentLocale = $derived(getLocale());
  const isVi = $derived(currentLocale === 'vi');
  const videoSrc = $derived(
    isVi ? '/media/drayage-ai-demo-60s-vi.mp4' : '/media/drayage-ai-demo-60s-en.mp4'
  );

  // Live pure-TS ISO 6346 validations
  const case1Iso = $derived(validateIso6346('SPDU6153429'));
  const case2Iso = $derived(validateIso6346(isoInput));
  const case3Iso = $derived(validateIso6346('GHDU3928411'));

  const case1StatusLabel = $derived(
    case1Decision === 'approved'
      ? m.drayage_sb_c1_status_approved()
      : case1Decision === 'retake'
        ? m.drayage_sb_c1_status_retake()
        : m.drayage_sb_c1_status_pending()
  );

  const case2StatusLabel = $derived(
    case2Merged ? m.drayage_sb_c2_status_merged() : m.drayage_sb_c2_status_split()
  );

  const case3StatusLabel = $derived(
    case3Confirmed
      ? m.drayage_sb_c3_status_confirmed()
      : m.drayage_sb_c3_status_pending()
  );

  function confirmCase3WhatsApp() {
    const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    case3Confirmed = true;
    case3ConfirmedAt = nowIso;
    // Deterministic synthetic audit digest (pure client, zero PII)
    const seed = `DN-DM-2026-4108|GHDU3928411|26.4207N,50.0888E|${nowIso}`;
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < seed.length; i++) {
      const code = seed.charCodeAt(i);
      h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b) >>> 0;
    }
    case3AuditHash = `SHA256:${h1.toString(16).padStart(8, '0').toUpperCase()}${h2.toString(16).padStart(8, '0').toUpperCase()}`;
  }

  function resetCase3() {
    case3Confirmed = false;
    case3ConfirmedAt = null;
    case3AuditHash = null;
  }

  function handleDownloadXlsx() {
    const byteLength = downloadDrayageSandboxXlsx({
      locale: isVi ? 'vi' : 'en',
      case1Decision,
      case2Merged,
      case2TestedContainer: case2Iso.normalized || 'SPDU4829108',
      case2TestedValid: case2Iso.valid,
      case3Confirmed,
      case3ConfirmedAt,
      case3AuditHash
    });
    lastExportBytes = byteLength;
  }

  function handleIsoInput(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    isoInput = target.value.toUpperCase();
  }
</script>

<div class="w-full min-w-0 flex-1 bg-[#0a1329] text-[#e2e8f0] flex flex-col justify-between">
  <!-- Top Bar: Fixed NDA-Safe Badge + Mode Switcher -->
  <div
    class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#070e22] border-b border-[rgba(74,144,226,0.3)]"
  >
    <div class="flex flex-wrap items-center gap-2.5 min-w-0">
      <span
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[rgba(245,158,11,0.18)] border border-[rgba(245,158,11,0.55)] font-mono text-[11px] font-bold uppercase tracking-wider text-[#fcd34d] max-w-full"
      >
        <ShieldCheck size={13} class="text-[#fbbf24] shrink-0" />
        <span class="truncate">{m.drayage_sb_nda_badge()}</span>
      </span>
      <span class="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-[#93c5fd] truncate">
        <Lock size={12} class="text-[#34d399] shrink-0" />
        <span class="truncate">ISO 6346 · Zero-Dep OOXML</span>
      </span>
    </div>

    <!-- Mode Switcher: Stress-Test Sandbox (Default) vs Video Demo 60s -->
    <div
      class="inline-flex items-center bg-[#101e44] p-1 rounded border border-[rgba(74,144,226,0.35)] shrink-0 max-w-full"
      role="tablist"
      aria-label={m.drayage_sb_mode_label()}
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeMode === 'sandbox'}
        onclick={() => (activeMode = 'sandbox')}
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer {activeMode === 'sandbox'
          ? 'bg-[#3287ff] text-white font-bold shadow-sm'
          : 'text-[#cbd5e1] hover:text-white'}"
      >
        <Layers size={13} class="shrink-0" />
        <span>{m.drayage_demo_tab_sim()}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeMode === 'video'}
        onclick={() => {
          activeMode = 'video';
          videoUnavailable = false;
        }}
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer {activeMode === 'video'
          ? 'bg-[#3287ff] text-white font-bold shadow-sm'
          : 'text-[#cbd5e1] hover:text-white'}"
      >
        <Play size={13} class="shrink-0" />
        <span>{m.drayage_demo_tab_video()}</span>
      </button>
    </div>
  </div>

  {#if activeMode === 'video'}
    <!-- 60s Optimized Demo Video Player (EN / VI Paraglide synced via {#key videoSrc}) -->
    <div class="p-4 sm:p-1gu flex flex-col gap-4">
      {#if !videoUnavailable}
        <div
          class="relative w-full max-w-4xl mx-auto aspect-video bg-[#070e22] border border-[rgba(74,144,226,0.3)] overflow-hidden"
        >
          {#key videoSrc}
            <video
              class="w-full h-full object-contain"
              controls
              playsinline
              preload="metadata"
              src={videoSrc}
              onerror={() => (videoUnavailable = true)}
            >
              <track kind="captions" />
            </video>
          {/key}
        </div>
        <div class="max-w-4xl mx-auto w-full flex flex-wrap items-center justify-between gap-3">
          <p class="text-xs text-[#cbd5e1] leading-relaxed">
            {m.drayage_sb_video_caption()}
          </p>
          <button
            type="button"
            onclick={() => (activeMode = 'sandbox')}
            class="btn-cta-outline text-white !border-[rgba(74,144,226,0.45)] hover:!bg-white/10 !h-9 !px-4 text-[11px] shrink-0"
          >
            <Layers size={13} class="shrink-0 mr-1.5" />
            <span>{m.drayage_demo_tab_sim()}</span>
          </button>
        </div>
      {:else}
        <div class="p-4 bg-[#101e44] border border-[rgba(74,144,226,0.35)] flex flex-col gap-3">
          <div class="flex items-start gap-2.5">
            <Play size={16} class="text-[#60a5fa] shrink-0 mt-0.5" />
            <p class="text-xs text-[#cbd5e1] leading-relaxed">
              {m.drayage_demo_video_fallback()}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onclick={() => (activeMode = 'sandbox')}
              class="btn-cta-primary !h-9 !px-4 text-[11px]"
            >
              {m.drayage_demo_tab_sim()}
            </button>
            <a
              href="#free-audit-form"
              class="btn-cta-outline text-white !border-[rgba(74,144,226,0.4)] hover:!bg-white/10 !h-9 !px-4 text-[11px]"
            >
              {m.drayage_hero_cta_primary()}
            </a>
          </div>
        </div>
      {/if}
    </div>
  {:else}
    <!-- Interactive Stress-Test Sandbox (3 Edge Cases) -->
    <div class="p-4 sm:p-1gu flex flex-col gap-4 min-w-0">
      <!-- 3 One-Tap Scenario Tabs -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <button
          type="button"
          onclick={() => (activeCase = 1)}
          class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded border text-left transition-colors cursor-pointer min-w-0 {activeCase === 1
            ? 'bg-[#1c3575] border-[#60a5fa] text-white'
            : 'bg-[#101e44] border-[rgba(74,144,226,0.25)] text-[#cbd5e1] hover:border-[#60a5fa]/60'}"
        >
          <div class="flex items-center gap-2 min-w-0">
            <Camera size={15} class="text-[#fbbf24] shrink-0" />
            <span class="font-mono text-xs font-semibold truncate">{m.drayage_sb_case1_tab()}</span>
          </div>
          <span
            class="px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 {case1Decision === 'approved'
              ? 'bg-[rgba(16,185,129,0.2)] text-[#34d399] border border-[rgba(16,185,129,0.4)]'
              : case1Decision === 'retake'
                ? 'bg-[rgba(244,63,94,0.2)] text-[#fda4af] border border-[rgba(244,63,94,0.45)]'
                : 'bg-[rgba(245,158,11,0.2)] text-[#fcd34d] border border-[rgba(245,158,11,0.45)]'}"
          >
            {case1StatusLabel}
          </span>
        </button>

        <button
          type="button"
          onclick={() => (activeCase = 2)}
          class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded border text-left transition-colors cursor-pointer min-w-0 {activeCase === 2
            ? 'bg-[#1c3575] border-[#60a5fa] text-white'
            : 'bg-[#101e44] border-[rgba(74,144,226,0.25)] text-[#cbd5e1] hover:border-[#60a5fa]/60'}"
        >
          <div class="flex items-center gap-2 min-w-0">
            <GitMerge size={15} class="text-[#60a5fa] shrink-0" />
            <span class="font-mono text-xs font-semibold truncate">{m.drayage_sb_case2_tab()}</span>
          </div>
          <span
            class="px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 {case2Merged
              ? 'bg-[rgba(16,185,129,0.2)] text-[#34d399] border border-[rgba(16,185,129,0.4)]'
              : 'bg-[rgba(50,135,255,0.2)] text-[#93c5fd] border border-[rgba(96,165,250,0.4)]'}"
          >
            {case2StatusLabel}
          </span>
        </button>

        <button
          type="button"
          onclick={() => (activeCase = 3)}
          class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded border text-left transition-colors cursor-pointer min-w-0 {activeCase === 3
            ? 'bg-[#1c3575] border-[#60a5fa] text-white'
            : 'bg-[#101e44] border-[rgba(74,144,226,0.25)] text-[#cbd5e1] hover:border-[#60a5fa]/60'}"
        >
          <div class="flex items-center gap-2 min-w-0">
            <MessageSquare size={15} class="text-[#34d399] shrink-0" />
            <span class="font-mono text-xs font-semibold truncate">{m.drayage_sb_case3_tab()}</span>
          </div>
          <span
            class="px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 {case3Confirmed
              ? 'bg-[rgba(16,185,129,0.2)] text-[#34d399] border border-[rgba(16,185,129,0.4)]'
              : 'bg-[rgba(245,158,11,0.2)] text-[#fcd34d] border border-[rgba(245,158,11,0.45)]'}"
          >
            {case3StatusLabel}
          </span>
        </button>
      </div>

      <!-- ================================================================== -->
      <!-- CASE 1: Blurry / Backlit Gate Photo (Zero-Hallucination Hold)      -->
      <!-- ================================================================== -->
      {#if activeCase === 1}
        <div class="flex flex-col gap-4 min-w-0">
          <!-- Case Header Bar -->
          <div
            class="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#101e44] border border-[rgba(74,144,226,0.25)] font-mono text-xs"
          >
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
              <span class="text-white font-bold">{m.drayage_sb_c1_company()}</span>
              <span class="text-[#64748b]">·</span>
              <span class="text-[#93c5fd]">BK-DEMO-2612-882</span>
              <span class="text-[#64748b]">·</span>
              <span class="text-[#34d399] font-semibold">SPDU6153429</span>
            </div>
            <span class="text-[11px] text-[#cbd5e1]">{m.drayage_sb_c1_title()}</span>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 min-w-0">
            <!-- Left: Simulated Document Previews (CSS/SVG, 0 real photos) -->
            <div class="lg:col-span-5 flex flex-col gap-3 min-w-0">
              <!-- SVG Simulated Backlit Bolt Seal Photo -->
              <div class="bg-[#0f1c3d] border border-[rgba(245,158,11,0.45)] p-3.5 flex flex-col gap-2.5">
                <div class="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span class="inline-flex items-center gap-1.5 text-[#fcd34d] font-semibold truncate">
                    <Camera size={13} class="shrink-0" />
                    <span class="truncate">{m.drayage_sb_c1_doc_seal_label()}</span>
                  </span>
                  <span class="px-1.5 py-0.5 rounded bg-[rgba(245,158,11,0.2)] text-[#fcd34d] text-[10px] shrink-0">
                    61.0% OCR
                  </span>
                </div>

                <!-- Pure SVG Simulation of Backlit Bolt Seal with Glare on Last Digit -->
                <div class="w-full overflow-hidden rounded border border-[rgba(74,144,226,0.3)] bg-[#070e22]">
                  <svg
                    viewBox="0 0 400 156"
                    class="w-full h-auto block"
                    role="img"
                    aria-label="Simulated backlit container bolt seal lock showing SL-90481 with glare obscuring the final digit"
                  >
                    <defs>
                      <linearGradient id="cb-sky-glare" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#0f172a" />
                        <stop offset="55%" stop-color="#1e293b" />
                        <stop offset="100%" stop-color="#fef3c7" stop-opacity="0.72" />
                      </linearGradient>
                      <radialGradient id="cb-sun-flare" cx="82%" cy="46%" r="36%">
                        <stop offset="0%" stop-color="#fffbeb" stop-opacity="0.92" />
                        <stop offset="45%" stop-color="#fde68a" stop-opacity="0.45" />
                        <stop offset="100%" stop-color="#fde68a" stop-opacity="0" />
                      </radialGradient>
                      <filter id="cb-digit-blur" x="-30%" y="-30%" width="160%" height="160%">
                        <feGaussianBlur stdDeviation="2.6" />
                      </filter>
                    </defs>

                    <!-- Corrugated Container Door Backdrop -->
                    <rect width="400" height="156" fill="url(#cb-sky-glare)" />
                    <g opacity="0.16" stroke="#93c5fd" stroke-width="1">
                      <line x1="40" y1="0" x2="40" y2="156" />
                      <line x1="90" y1="0" x2="90" y2="156" />
                      <line x1="140" y1="0" x2="140" y2="156" />
                      <line x1="190" y1="0" x2="190" y2="156" />
                      <line x1="240" y1="0" x2="240" y2="156" />
                      <line x1="290" y1="0" x2="290" y2="156" />
                      <line x1="340" y1="0" x2="340" y2="156" />
                    </g>

                    <!-- Metal Locking Bar + Bolt Seal Cylinder -->
                    <rect x="28" y="44" width="344" height="68" rx="8" fill="#1e293b" stroke="#475569" stroke-width="2" />
                    <rect x="44" y="54" width="312" height="48" rx="5" fill="#0f172a" stroke="#64748b" stroke-width="1.5" />

                    <!-- Sharp Digits SL-90481 -->
                    <text
                      x="64"
                      y="86"
                      fill="#f8fafc"
                      font-family="monospace"
                      font-size="28"
                      font-weight="700"
                      letter-spacing="3"
                    >
                      SL-90481
                    </text>

                    <!-- Glared/Blurred Last Digit Box -->
                    <rect
                      x="252"
                      y="58"
                      width="40"
                      height="40"
                      rx="4"
                      fill="rgba(245,158,11,0.22)"
                      stroke="#f59e0b"
                      stroke-width="2"
                      stroke-dasharray="4 2"
                    />
                    <text
                      x="263"
                      y="86"
                      fill="#fef3c7"
                      font-family="monospace"
                      font-size="28"
                      font-weight="700"
                      filter="url(#cb-digit-blur)"
                    >
                      7
                    </text>
                    <text
                      x="306"
                      y="83"
                      fill="#fbbf24"
                      font-family="monospace"
                      font-size="14"
                      font-weight="700"
                    >
                      [?]
                    </text>

                    <!-- Backlight Sun Flare Overlay -->
                    <rect width="400" height="156" fill="url(#cb-sun-flare)" />

                    <!-- Watermark -->
                    <text
                      x="12"
                      y="20"
                      fill="#94a3b8"
                      font-family="monospace"
                      font-size="10"
                    >
                      SYNTHETIC GATE PHOTO · BACKLIT GLARE · NDA SAFE
                    </text>
                    <text
                      x="12"
                      y="142"
                      fill="#fcd34d"
                      font-family="monospace"
                      font-size="10"
                    >
                      OCR: SL-90481[?] (61.0%) · BOOKING: SL-904812
                    </text>
                  </svg>
                </div>

                <p class="font-mono text-[11px] text-[#fcd34d]">{m.drayage_sb_c1_doc_seal_hint()}</p>
              </div>

              <!-- Booking / EIR Reference Slip Card -->
              <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.3)] p-3.5 flex flex-col gap-2 font-mono text-xs">
                <div class="flex items-center justify-between gap-2 border-b border-[rgba(74,144,226,0.2)] pb-2">
                  <span class="text-[#93c5fd] font-semibold truncate">{m.drayage_sb_c1_doc_booking_label()}</span>
                  <span class="text-[10px] text-[#34d399] shrink-0">EIR · DEMO</span>
                </div>
                <div class="grid grid-cols-2 gap-2 text-[11px]">
                  <div class="p-2 bg-[#0a1329] border border-[rgba(74,144,226,0.2)]">
                    <div class="text-[#94a3b8] text-[10px]">Booking</div>
                    <div class="text-white font-semibold">BK-DEMO-2612-882</div>
                  </div>
                  <div class="p-2 bg-[#0a1329] border border-[rgba(74,144,226,0.2)]">
                    <div class="text-[#94a3b8] text-[10px]">Container</div>
                    <div class="text-[#34d399] font-semibold">SPDU6153429</div>
                  </div>
                  <div class="p-2 bg-[#0a1329] border border-[rgba(74,144,226,0.2)]">
                    <div class="text-[#94a3b8] text-[10px]">{m.drayage_sb_c1_doc_expected_seal()}</div>
                    <div class="text-white font-semibold">SL-904812</div>
                  </div>
                  <div class="p-2 bg-[#0a1329] border border-[rgba(74,144,226,0.2)]">
                    <div class="text-[#94a3b8] text-[10px]">{m.drayage_sb_c1_doc_plate()}</div>
                    <div class="text-white font-semibold">51C-002.45</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Right: OCR Confidence Table + Zero-Hallucination Banner + 1-Tap Controls -->
            <div class="lg:col-span-7 flex flex-col gap-3 min-w-0 justify-between">
              <div class="flex flex-col gap-3 min-w-0">
                <!-- Field Confidence Table -->
                <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.3)] p-3.5 flex flex-col gap-2.5">
                  <div class="flex items-center justify-between gap-2 font-mono text-xs">
                    <span class="text-[#93c5fd] font-semibold uppercase tracking-wider">
                      {m.drayage_sb_c1_table_title()}
                    </span>
                    <span class="text-[11px] text-[#34d399] tabular-nums">
                      {case1Iso.formulaSummary}
                    </span>
                  </div>

                  <div class="overflow-x-auto max-w-full">
                    <table class="w-full text-left font-mono text-xs border-collapse min-w-[460px]">
                      <thead>
                        <tr class="border-b border-[rgba(74,144,226,0.3)] text-[11px] text-[#94a3b8]">
                          <th class="py-2 pr-3">{m.drayage_sb_c1_col_field()}</th>
                          <th class="py-2 pr-3">{m.drayage_sb_c1_col_value()}</th>
                          <th class="py-2 pr-3">{m.drayage_sb_c1_col_conf()}</th>
                          <th class="py-2">{m.drayage_sb_c1_col_status()}</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-[rgba(74,144,226,0.18)] text-[11px]">
                        <tr>
                          <td class="py-2 pr-3 text-[#cbd5e1]">{m.drayage_sb_c1_field_container()}</td>
                          <td class="py-2 pr-3 text-white font-bold">SPDU6153429</td>
                          <td class="py-2 pr-3 text-[#34d399] font-semibold tabular-nums">98.4%</td>
                          <td class="py-2 text-[#34d399]">{m.drayage_sb_c1_iso_valid()}</td>
                        </tr>
                        <tr>
                          <td class="py-2 pr-3 text-[#cbd5e1]">{m.drayage_sb_c1_field_booking()}</td>
                          <td class="py-2 pr-3 text-white font-bold">BK-DEMO-2612-882</td>
                          <td class="py-2 pr-3 text-[#34d399] font-semibold tabular-nums">97.1%</td>
                          <td class="py-2 text-[#34d399]">{m.drayage_sb_c1_matched()}</td>
                        </tr>
                        <tr>
                          <td class="py-2 pr-3 text-[#cbd5e1]">{m.drayage_sb_c1_field_plate()}</td>
                          <td class="py-2 pr-3 text-white font-bold">51C-002.45</td>
                          <td class="py-2 pr-3 text-[#34d399] font-semibold tabular-nums">95.2%</td>
                          <td class="py-2 text-[#34d399]">{m.drayage_sb_c1_matched()}</td>
                        </tr>
                        <tr
                          class={case1Decision === 'approved'
                            ? 'bg-[rgba(16,185,129,0.14)]'
                            : case1Decision === 'retake'
                              ? 'bg-[rgba(244,63,94,0.14)]'
                              : 'bg-[rgba(245,158,11,0.14)]'}
                        >
                          <td class="py-2.5 pr-3 text-white font-semibold">{m.drayage_sb_c1_field_seal()}</td>
                          <td class="py-2.5 pr-3 font-bold {case1Decision === 'approved' ? 'text-[#34d399]' : 'text-[#fcd34d]'}">
                            {case1Decision === 'approved' ? 'SL-904817' : 'SL-90481[?]'}
                          </td>
                          <td class="py-2.5 pr-3 font-bold tabular-nums {case1Decision === 'approved' ? 'text-[#34d399]' : 'text-[#fbbf24]'}">
                            {case1Decision === 'approved' ? '100% (Human)' : '61.0%'}
                          </td>
                          <td class="py-2.5 font-semibold {case1Decision === 'approved'
                            ? 'text-[#34d399]'
                            : case1Decision === 'retake'
                              ? 'text-[#fda4af]'
                              : 'text-[#fcd34d]'}">
                            {case1Decision === 'approved'
                              ? m.drayage_sb_c1_status_approved()
                              : case1Decision === 'retake'
                                ? m.drayage_sb_c1_status_retake()
                                : m.drayage_sb_c1_seal_blurry_tag()}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <!-- Zero-Hallucination Guardrail Banner -->
                <div
                  class="p-3.5 border flex items-start gap-2.5 {case1Decision === 'approved'
                    ? 'bg-[rgba(16,185,129,0.12)] border-[rgba(16,185,129,0.45)]'
                    : case1Decision === 'retake'
                      ? 'bg-[rgba(244,63,94,0.12)] border-[rgba(244,63,94,0.45)]'
                      : 'bg-[rgba(245,158,11,0.12)] border-[rgba(245,158,11,0.5)]'}"
                >
                  {#if case1Decision === 'approved'}
                    <CheckCircle2 size={18} class="text-[#34d399] shrink-0 mt-0.5" />
                    <div class="flex flex-col gap-1 min-w-0">
                      <span class="font-mono text-xs font-bold text-[#34d399]">
                        {m.drayage_sb_c1_status_approved()}
                      </span>
                      <p class="text-xs text-[#d1fae5] leading-relaxed">
                        {m.drayage_sb_c1_result_approved()}
                      </p>
                    </div>
                  {:else if case1Decision === 'retake'}
                    <ShieldAlert size={18} class="text-[#fb7185] shrink-0 mt-0.5" />
                    <div class="flex flex-col gap-1 min-w-0">
                      <span class="font-mono text-xs font-bold text-[#fda4af]">
                        {m.drayage_sb_c1_status_retake()}
                      </span>
                      <p class="text-xs text-[#ffe4e6] leading-relaxed">
                        {m.drayage_sb_c1_result_retake()}
                      </p>
                    </div>
                  {:else}
                    <AlertTriangle size={18} class="text-[#fbbf24] shrink-0 mt-0.5" />
                    <div class="flex flex-col gap-1 min-w-0">
                      <span class="font-mono text-xs font-bold text-[#fcd34d]">
                        {m.drayage_sb_c1_banner_title()}
                      </span>
                      <p class="text-xs text-[#fef3c7] leading-relaxed">
                        {m.drayage_sb_c1_banner_desc()}
                      </p>
                    </div>
                  {/if}
                </div>
              </div>

              <!-- 1-Tap Dispatcher Action Controls -->
              <div class="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onclick={() => (case1Decision = 'approved')}
                  class="btn-cta-primary !h-10 !px-4 text-xs inline-flex items-center gap-2 !bg-[#10b981] hover:!bg-[#059669] text-[#030611] font-bold"
                >
                  <CheckCircle2 size={15} class="shrink-0" />
                  <span>{m.drayage_sb_c1_btn_approve()}</span>
                </button>
                <button
                  type="button"
                  onclick={() => (case1Decision = 'retake')}
                  class="btn-cta-outline !h-10 !px-4 text-xs inline-flex items-center gap-2 text-[#fda4af] !border-[rgba(244,63,94,0.55)] hover:!bg-[rgba(244,63,94,0.16)]"
                >
                  <Camera size={15} class="shrink-0" />
                  <span>{m.drayage_sb_c1_btn_retake()}</span>
                </button>
                <button
                  type="button"
                  onclick={() => (case1Decision = 'pending')}
                  disabled={case1Decision === 'pending'}
                  class="btn-cta-outline !h-10 !px-3.5 text-xs inline-flex items-center gap-1.5 text-[#cbd5e1] !border-[rgba(74,144,226,0.35)] hover:!bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw size={13} class="shrink-0" />
                  <span>{m.drayage_sb_reset()}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

      <!-- ================================================================== -->
      <!-- CASE 2: Multi-Day Split Docs (Day 1 -> 4 -> 7) + Live ISO 6346     -->
      <!-- ================================================================== -->
      {:else if activeCase === 2}
        <div class="flex flex-col gap-4 min-w-0">
          <!-- Case Header Bar -->
          <div
            class="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#101e44] border border-[rgba(74,144,226,0.25)] font-mono text-xs"
          >
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
              <span class="text-white font-bold">BK-DEMO-2612-881</span>
              <span class="text-[#64748b]">·</span>
              <span class="text-[#34d399] font-semibold">SPDU4829108</span>
              <span class="text-[#64748b]">·</span>
              <span class="text-[#93c5fd]">{m.drayage_sb_c2_route()}</span>
            </div>
            <span class="text-[11px] text-[#cbd5e1]">{m.drayage_sb_c2_title()}</span>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 min-w-0">
            <!-- Left: Multi-Day Split Docs -> 1-Tap Unified Trip Row -->
            <div class="lg:col-span-7 flex flex-col gap-3 min-w-0">
              {#if !case2Merged}
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.3)] p-3.5 flex flex-col gap-2">
                    <div class="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span class="inline-flex items-center gap-1 text-[#93c5fd] font-bold">
                        <Calendar size={12} class="shrink-0" />
                        <span>{m.drayage_sb_c2_day1_badge()}</span>
                      </span>
                      <span class="text-[10px] text-[#94a3b8]">1/3</span>
                    </div>
                    <div class="text-xs font-semibold text-white leading-snug">
                      {m.drayage_sb_c2_day1_title()}
                    </div>
                    <div class="mt-auto pt-2 border-t border-[rgba(74,144,226,0.2)] font-mono text-sm font-bold text-[#fcd34d] tabular-nums">
                      {m.drayage_sb_c2_day1_amount()}
                    </div>
                  </div>

                  <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.3)] p-3.5 flex flex-col gap-2">
                    <div class="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span class="inline-flex items-center gap-1 text-[#93c5fd] font-bold">
                        <Calendar size={12} class="shrink-0" />
                        <span>{m.drayage_sb_c2_day4_badge()}</span>
                      </span>
                      <span class="text-[10px] text-[#94a3b8]">2/3</span>
                    </div>
                    <div class="text-xs font-semibold text-white leading-snug">
                      {m.drayage_sb_c2_day4_title()}
                    </div>
                    <div class="mt-auto pt-2 border-t border-[rgba(74,144,226,0.2)] font-mono text-[11px] font-semibold text-[#34d399]">
                      {m.drayage_sb_c2_day4_meta()}
                    </div>
                  </div>

                  <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.3)] p-3.5 flex flex-col gap-2">
                    <div class="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span class="inline-flex items-center gap-1 text-[#93c5fd] font-bold">
                        <Calendar size={12} class="shrink-0" />
                        <span>{m.drayage_sb_c2_day7_badge()}</span>
                      </span>
                      <span class="text-[10px] text-[#94a3b8]">3/3</span>
                    </div>
                    <div class="text-xs font-semibold text-white leading-snug">
                      {m.drayage_sb_c2_day7_title()}
                    </div>
                    <div class="mt-auto pt-2 border-t border-[rgba(74,144,226,0.2)] font-mono text-sm font-bold text-[#fcd34d] tabular-nums">
                      {m.drayage_sb_c2_day7_amount()}
                    </div>
                  </div>
                </div>
              {:else}
                <!-- Unified Reconciled Trip Row -->
                <div class="bg-[rgba(16,185,129,0.12)] border border-[rgba(16,185,129,0.5)] p-4 flex flex-col gap-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#34d399]">
                      <CheckCircle2 size={15} class="shrink-0" />
                      <span>{m.drayage_sb_c2_merged_badge()}</span>
                    </span>
                    <span class="font-mono text-sm font-bold text-white tabular-nums">
                      {m.drayage_sb_c2_total_label()}: <span class="text-[#34d399]">{m.drayage_sb_c2_total_amount()}</span>
                    </span>
                  </div>

                  <div class="overflow-x-auto max-w-full">
                    <table class="w-full text-left font-mono text-[11px] border-collapse min-w-[460px]">
                      <thead>
                        <tr class="border-b border-[rgba(16,185,129,0.35)] text-[#a7f3d0]">
                          <th class="py-1.5 pr-3">Booking</th>
                          <th class="py-1.5 pr-3">Container</th>
                          <th class="py-1.5 pr-3">Seal</th>
                          <th class="py-1.5 pr-3">Docs</th>
                          <th class="py-1.5 text-right">{m.drayage_sb_c2_total_label()}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr class="text-white">
                          <td class="py-2 pr-3 font-semibold">BK-DEMO-2612-881</td>
                          <td class="py-2 pr-3 text-[#34d399] font-bold">SPDU4829108</td>
                          <td class="py-2 pr-3">SL-849201</td>
                          <td class="py-2 pr-3 text-[#a7f3d0]">Day 1 + Day 4 + Day 7 (3/3)</td>
                          <td class="py-2 text-right font-bold text-[#34d399] tabular-nums">
                            {m.drayage_sb_c2_total_amount()}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              {/if}

              <div class="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onclick={() => (case2Merged = true)}
                  disabled={case2Merged}
                  class="btn-cta-primary !h-10 !px-4 text-xs inline-flex items-center gap-2 !bg-[#3287ff] hover:!bg-[#1d65d9] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <GitMerge size={15} class="shrink-0" />
                  <span>{m.drayage_sb_c2_btn_merge()}</span>
                </button>
                <button
                  type="button"
                  onclick={() => (case2Merged = false)}
                  disabled={!case2Merged}
                  class="btn-cta-outline !h-10 !px-3.5 text-xs inline-flex items-center gap-1.5 text-[#cbd5e1] !border-[rgba(74,144,226,0.35)] hover:!bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw size={13} class="shrink-0" />
                  <span>{m.drayage_sb_reset()}</span>
                </button>
              </div>
            </div>

            <!-- Right: Live ISO 6346 Pure-TS Check-Digit Validator -->
            <div
              class="lg:col-span-5 bg-[#0f1c3d] border p-4 flex flex-col gap-3 min-w-0 {case2Iso.valid
                ? 'border-[rgba(16,185,129,0.45)]'
                : 'border-[rgba(244,63,94,0.65)]'}"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-xs font-bold text-[#93c5fd] uppercase tracking-wider">
                  {m.drayage_sb_c2_iso_title()}
                </span>
                {#if case2Iso.valid}
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[rgba(16,185,129,0.2)] text-[#34d399] border border-[rgba(16,185,129,0.45)] font-mono text-[10px] font-bold shrink-0">
                    <CheckCircle2 size={12} class="shrink-0" />
                    <span>{m.drayage_sb_c2_iso_valid_badge()}</span>
                  </span>
                {:else}
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[rgba(244,63,94,0.22)] text-[#fda4af] border border-[rgba(244,63,94,0.6)] font-mono text-[10px] font-bold shrink-0">
                    <XCircle size={12} class="shrink-0" />
                    <span>{m.drayage_sb_c2_iso_invalid_badge()}</span>
                  </span>
                {/if}
              </div>

              <div class="flex flex-col gap-1.5">
                <label for="iso6346-live-input" class="font-mono text-[11px] text-[#94a3b8]">
                  {m.drayage_sb_c2_iso_input_label()}
                </label>
                <input
                  id="iso6346-live-input"
                  type="text"
                  maxlength="14"
                  value={isoInput}
                  oninput={handleIsoInput}
                  class="w-full px-3 py-2 bg-[#070e22] border rounded font-mono text-sm font-bold tracking-widest uppercase focus:outline-none {case2Iso.valid
                    ? 'border-[rgba(16,185,129,0.55)] text-[#34d399] focus:border-[#34d399]'
                    : 'border-[rgba(244,63,94,0.75)] text-[#fda4af] focus:border-[#fb7185]'}"
                />
              </div>

              <!-- Live Weighted-Sum Math Breakdown -->
              <div
                class="p-3 rounded font-mono text-xs flex flex-col gap-1.5 {case2Iso.valid
                  ? 'bg-[rgba(16,185,129,0.1)] text-[#d1fae5]'
                  : 'bg-[rgba(244,63,94,0.14)] text-[#ffe4e6]'}"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] opacity-80">Weighted Sum:</span>
                  <span class="font-bold tabular-nums">{case2Iso.formulaSummary}</span>
                </div>
                {#if !case2Iso.valid}
                  <p class="font-sans text-[11px] text-[#fecdd3] leading-snug">
                    {case2Iso.reason === 'CHECK_DIGIT_MISMATCH'
                      ? m.drayage_sb_c2_iso_mismatch_msg()
                      : m.drayage_sb_c2_iso_format_msg()}
                  </p>
                {/if}
              </div>

              <!-- 1-Tap Corrupt / Restore Buttons -->
              <div class="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onclick={() => (isoInput = 'SPDU4829103')}
                  class="px-3 py-1.5 rounded font-mono text-[11px] font-semibold border transition-colors cursor-pointer bg-[rgba(244,63,94,0.16)] border-[rgba(244,63,94,0.55)] text-[#fda4af] hover:bg-[rgba(244,63,94,0.28)]"
                >
                  {m.drayage_sb_c2_iso_btn_corrupt()}
                </button>
                <button
                  type="button"
                  onclick={() => (isoInput = 'SPDU4829108')}
                  class="px-3 py-1.5 rounded font-mono text-[11px] font-semibold border transition-colors cursor-pointer bg-[#101e44] border-[rgba(74,144,226,0.4)] text-[#93c5fd] hover:text-white"
                >
                  {m.drayage_sb_c2_iso_btn_restore()}
                </button>
              </div>
            </div>
          </div>
        </div>

      <!-- ================================================================== -->
      <!-- CASE 3: GCC Bilingual Arabic/EN POD + 1-Tap WhatsApp Confirmation  -->
      <!-- ================================================================== -->
      {:else}
        <div class="flex flex-col gap-4 min-w-0">
          <!-- Case Header Bar -->
          <div
            class="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#101e44] border border-[rgba(74,144,226,0.25)] font-mono text-xs"
          >
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
              <span class="text-white font-bold">Gulf Horizon Demo Transport — Dammam</span>
              <span class="text-[#64748b]">·</span>
              <span class="text-[#93c5fd]">DN-DM-2026-4108</span>
              <span class="text-[#64748b]">·</span>
              <span class="text-[#34d399] font-semibold">GHDU3928411 ({case3Iso.formulaSummary})</span>
            </div>
            <span class="text-[11px] text-[#cbd5e1]">{m.drayage_sb_c3_title()}</span>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 min-w-0">
            <!-- Left: Bilingual Arabic (RTL) & English POD Card -->
            <div class="lg:col-span-7 bg-[#0f1c3d] border border-[rgba(74,144,226,0.35)] p-4 flex flex-col gap-3 min-w-0">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(74,144,226,0.25)] pb-2.5">
                <span class="font-mono text-[11px] uppercase tracking-wider text-[#93c5fd] font-semibold">
                  {m.drayage_sb_c3_pod_label()}
                </span>
                <span class="font-mono text-[11px] text-[#fcd34d] font-semibold tabular-nums">
                  4,850 SAR · 24 Pallets · 18,400 kg
                </span>
              </div>

              <!-- Bilingual Header Strip -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#0a1329] border border-[rgba(74,144,226,0.22)]">
                <div class="flex flex-col gap-1 text-left">
                  <span class="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">PROOF OF DELIVERY (EN)</span>
                  <span class="text-sm font-bold text-white">Al-Noor Industrial Trading (Demo)</span>
                  <span class="font-mono text-[11px] text-[#cbd5e1]">DN-DM-2026-4108 · GHDU3928411</span>
                  <span class="font-mono text-[11px] text-[#93c5fd]">24 Pallets · 18,400 kg · 4,850 SAR</span>
                </div>
                <div dir="rtl" lang="ar" class="flex flex-col gap-1 text-right sm:border-r sm:border-[rgba(74,144,226,0.22)] sm:pr-3">
                  <span class="text-[11px] text-[#94a3b8]">إشعار تسليم بضاعة (POD)</span>
                  <span class="text-sm font-bold text-white">شركة النور للتجارة الصناعية (تجريبي)</span>
                  <span class="text-xs text-[#cbd5e1]">رقم الإرسالية: DN-DM-2026-4108 · الدمام</span>
                  <span class="text-xs text-[#34d399]">٢٤ طبلية · ١٨٬٤٠٠ كجم · ٤٬٨٥٠ ر.س</span>
                </div>
              </div>

              <!-- Automated Stamp & Wet Signature Verification Checks -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div class="p-3 bg-[rgba(16,185,129,0.1)] border border-[rgba(16,185,129,0.4)] flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <Stamp size={16} class="text-[#34d399] shrink-0" />
                    <div class="flex flex-col min-w-0">
                      <span class="text-xs font-semibold text-white truncate">{m.drayage_sb_c3_stamp_label()}</span>
                      <span dir="rtl" lang="ar" class="text-[11px] text-[#a7f3d0]">ختم الشركة — تم التحقق</span>
                    </div>
                  </div>
                  <span class="font-mono text-xs font-bold text-[#34d399] tabular-nums shrink-0">96.4% ✓</span>
                </div>

                <div class="p-3 bg-[rgba(16,185,129,0.1)] border border-[rgba(16,185,129,0.4)] flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <PenTool size={16} class="text-[#34d399] shrink-0" />
                    <div class="flex flex-col min-w-0">
                      <span class="text-xs font-semibold text-white truncate">{m.drayage_sb_c3_sig_label()}</span>
                      <span dir="rtl" lang="ar" class="text-[11px] text-[#a7f3d0]">توقيع المستلم — تم التحقق</span>
                    </div>
                  </div>
                  <span class="font-mono text-xs font-bold text-[#34d399] tabular-nums shrink-0">94.8% ✓</span>
                </div>
              </div>
            </div>

            <!-- Right: 1-Tap WhatsApp Consignee Sign-Off & Live Invoice Readiness -->
            <div class="lg:col-span-5 bg-[#0f1c3d] border border-[rgba(74,144,226,0.35)] p-4 flex flex-col justify-between gap-3 min-w-0">
              <div class="flex flex-col gap-3 min-w-0">
                <div class="flex items-center justify-between gap-2 font-mono text-xs border-b border-[rgba(74,144,226,0.25)] pb-2">
                  <span class="inline-flex items-center gap-1.5 text-[#34d399] font-bold truncate">
                    <MessageSquare size={14} class="shrink-0" />
                    <span class="truncate">{m.drayage_sb_c3_wa_header()}</span>
                  </span>
                  <span class="text-[10px] text-[#94a3b8] shrink-0">Dammam · GCC</span>
                </div>

                {#if !case3Confirmed}
                  <p class="text-xs text-[#cbd5e1] leading-relaxed">
                    {m.drayage_sb_c3_wa_pending_msg()}
                  </p>
                {:else}
                  <div class="p-3 bg-[rgba(16,185,129,0.14)] border border-[rgba(16,185,129,0.5)] flex flex-col gap-2">
                    <div class="flex items-center gap-2 text-[#34d399] font-mono text-xs font-bold">
                      <CheckCircle2 size={15} class="shrink-0" />
                      <span>{m.drayage_sb_c3_wa_confirmed_banner()}</span>
                    </div>
                    <div class="font-mono text-[11px] text-[#d1fae5] flex flex-col gap-1 break-words">
                      <div>Consignee: <strong class="text-white">Faisal Al-Qahtani (Demo)</strong></div>
                      <div class="inline-flex items-center gap-1.5">
                        <MapPin size={12} class="text-[#34d399] shrink-0" />
                        <span>GPS: 26.4207° N, 50.0888° E</span>
                      </div>
                      <div>UTC: {case3ConfirmedAt}</div>
                      <div class="text-[#93c5fd] break-all">{case3AuditHash}</div>
                    </div>
                  </div>
                {/if}
              </div>

              <div class="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onclick={confirmCase3WhatsApp}
                  disabled={case3Confirmed}
                  class="btn-cta-primary !h-10 !px-4 text-xs inline-flex items-center gap-2 !bg-[#10b981] hover:!bg-[#059669] text-[#030611] font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MessageSquare size={15} class="shrink-0" />
                  <span>{m.drayage_sb_c3_btn_confirm()}</span>
                </button>
                <button
                  type="button"
                  onclick={resetCase3}
                  disabled={!case3Confirmed}
                  class="btn-cta-outline !h-10 !px-3.5 text-xs inline-flex items-center gap-1.5 text-[#cbd5e1] !border-[rgba(74,144,226,0.35)] hover:!bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw size={13} class="shrink-0" />
                  <span>{m.drayage_sb_reset()}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      {/if}
    </div>
  {/if}

  <!-- Always-Visible Real Client-Side .xlsx Export Bar -->
  <div
    class="px-4 py-3.5 sm:px-1gu bg-[#070e22] border-t border-[rgba(74,144,226,0.35)] flex flex-col gap-3"
  >
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div class="flex flex-col gap-1.5 min-w-0">
        <div class="flex items-center gap-2 font-mono text-xs font-bold text-white">
          <FileSpreadsheet size={15} class="text-[#34d399] shrink-0" />
          <span class="truncate">{m.drayage_sb_xlsx_title()}</span>
        </div>

        <!-- Live 3-Case Summary Chips -->
        <div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span class="px-2 py-0.5 rounded bg-[#101e44] border border-[rgba(74,144,226,0.3)] text-[#cbd5e1]">
            1: <strong class="text-white">{case1StatusLabel}</strong>
          </span>
          <span class="px-2 py-0.5 rounded bg-[#101e44] border border-[rgba(74,144,226,0.3)] text-[#cbd5e1]">
            2: <strong class="text-white">{case2StatusLabel}</strong>
          </span>
          <span class="px-2 py-0.5 rounded bg-[#101e44] border border-[rgba(74,144,226,0.3)] text-[#cbd5e1]">
            3: <strong class="text-white">{case3StatusLabel}</strong>
          </span>
        </div>
      </div>

      <button
        type="button"
        onclick={handleDownloadXlsx}
        class="btn-cta-primary !h-11 !px-5 text-xs inline-flex items-center justify-center gap-2 !bg-[#3287ff] hover:!bg-[#1d65d9] shrink-0"
      >
        <Download size={15} class="shrink-0" />
        <span>{m.drayage_sb_xlsx_btn()}</span>
      </button>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#94a3b8]">
      <span>{m.drayage_sb_xlsx_note()}</span>
      {#if lastExportBytes !== null}
        <span class="text-[#34d399] font-semibold">
          {m.drayage_sb_xlsx_downloaded()} ({(lastExportBytes / 1024).toFixed(1)} KB)
        </span>
      {/if}
    </div>
  </div>
</div>
