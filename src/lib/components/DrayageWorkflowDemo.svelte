<script lang="ts">
  import { getLocale } from '$lib/paraglide/runtime';
  import * as m from '$lib/paraglide/messages';
  import {
    Play,
    Layers,
    MessageSquare,
    ShieldAlert,
    FileSpreadsheet,
    MailCheck,
    CheckCircle2,
    AlertTriangle,
    Search,
    Camera,
    Paperclip
  } from 'lucide-svelte';

  let activeMode = $state<'sim' | 'video'>('sim');
  let activeStep = $state<0 | 1 | 2 | 3>(1);
  let videoUnavailable = $state(false);

  const currentLocale = $derived(getLocale());
  const isVi = $derived(currentLocale === 'vi');
  const videoSrc = $derived(
    isVi ? '/media/drayage-ai-demo-60s-vi.mp4' : '/media/drayage-ai-demo-60s-en.mp4'
  );

  const stepTabs = $derived([
    { id: 0 as const, label: m.drayage_demo_step1_label(), icon: MessageSquare },
    { id: 1 as const, label: m.drayage_demo_step2_label(), icon: ShieldAlert },
    { id: 2 as const, label: m.drayage_demo_step3_label(), icon: FileSpreadsheet },
    { id: 3 as const, label: m.drayage_demo_step4_label(), icon: MailCheck }
  ]);
</script>

<div class="w-full min-w-0 bg-[#0a1329] grid-ring text-[#e2e8f0] overflow-hidden">
  <!-- Cockpit Top Bar -->
  <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#070e22] border-b border-[rgba(74,144,226,0.25)]">
    <div class="flex items-center gap-2 min-w-0">
      <span class="w-2 h-2 rounded-full bg-[var(--cb-emerald-500)] shrink-0"></span>
      <span class="font-mono text-[11px] uppercase tracking-wider text-[#93c5fd] truncate">
        {m.drayage_demo_company()}
      </span>
    </div>

    <!-- Mode Switcher: Interactive Workflow vs 60s Video -->
    <div class="inline-flex items-center bg-[#101e44] p-0.5 rounded border border-[rgba(74,144,226,0.3)] shrink-0">
      <button
        type="button"
        onclick={() => (activeMode = 'sim')}
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer {activeMode === 'sim'
          ? 'bg-[#22439c] text-white font-semibold'
          : 'text-[#94a3b8] hover:text-white'}"
      >
        <Layers size={12} class="shrink-0" />
        <span>{m.drayage_demo_tab_sim()}</span>
      </button>
      <button
        type="button"
        onclick={() => {
          activeMode = 'video';
          videoUnavailable = false;
        }}
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer {activeMode === 'video'
          ? 'bg-[#22439c] text-white font-semibold'
          : 'text-[#94a3b8] hover:text-white'}"
      >
        <Play size={12} class="shrink-0" />
        <span>{m.drayage_demo_tab_video()}</span>
      </button>
    </div>
  </div>

  {#if activeMode === 'video'}
    <!-- 60s Video Player (mounted cleanly when /media/drayage-ai-demo-60s-{en|vi}.mp4 is present) -->
    <div class="p-4 flex flex-col gap-3">
      {#if !videoUnavailable}
        <div class="relative w-full aspect-video bg-[#070e22] border border-[rgba(74,144,226,0.25)] overflow-hidden">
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
        </div>
      {:else}
        <div class="p-4 bg-[#101e44] border border-[rgba(74,144,226,0.3)] flex flex-col gap-3">
          <div class="flex items-start gap-2.5">
            <Play size={16} class="text-[#60a5fa] shrink-0 mt-0.5" />
            <p class="text-xs text-[#cbd5e1] leading-relaxed">
              {m.drayage_demo_video_fallback()}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onclick={() => (activeMode = 'sim')}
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
    <!-- Interactive 4-Step Synthetic Port Workflow -->
    <div class="p-4 flex flex-col gap-3 min-w-0">
      <!-- Step Selector Tabs -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {#each stepTabs as tab (tab.id)}
          {@const TabIcon = tab.icon}
          <button
            type="button"
            onclick={() => (activeStep = tab.id)}
            class="flex items-center justify-center gap-1.5 px-2 py-2 text-[11px] font-mono rounded border transition-colors cursor-pointer min-w-0 {activeStep === tab.id
              ? 'bg-[#1c3575] border-[#60a5fa] text-white font-semibold'
              : 'bg-[#101e44] border-[rgba(74,144,226,0.2)] text-[#94a3b8] hover:text-white'}"
          >
            <TabIcon size={12} class="shrink-0" />
            <span class="truncate">{tab.label}</span>
          </button>
        {/each}
      </div>

      <!-- Booking Header Telemetry -->
      <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#101e44] border border-[rgba(74,144,226,0.2)] font-mono text-[11px]">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-[#64748b]">BK:</span>
          <span class="text-white font-semibold">BK-2612-88410</span>
        </div>
        <span class="text-[#93c5fd] truncate">{m.drayage_demo_route()}</span>
      </div>

      <!-- Stage Panels -->
      {#if activeStep === 0}
        <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.25)] p-3.5 flex flex-col gap-3 font-mono text-xs">
          <div class="flex items-center justify-between gap-2 border-b border-[rgba(74,144,226,0.2)] pb-2">
            <span class="text-[#93c5fd] font-semibold truncate">{m.drayage_demo_group()}</span>
            <span class="px-2 py-0.5 text-[10px] rounded bg-[rgba(16,185,129,0.18)] text-[#34d399] border border-[rgba(16,185,129,0.35)] shrink-0">
              ZERO DRIVER APP
            </span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="p-3 bg-[#0a1329] border border-[rgba(74,144,226,0.25)] flex flex-col gap-1.5">
              <div class="flex items-center gap-1.5 text-[#60a5fa] text-[11px]">
                <Camera size={13} class="shrink-0" />
                <span>EIR_CBDU4829105.jpg</span>
              </div>
              <div class="text-[11px] text-[#cbd5e1]">
                Container: <strong class="text-white">CBDU4829105</strong>
              </div>
              <div class="text-[10px] text-[#94a3b8]">Skewed night photo · 00:04s OCR</div>
            </div>
            <div class="p-3 bg-[#0a1329] border border-[rgba(244,63,94,0.45)] flex flex-col gap-1.5">
              <div class="flex items-center gap-1.5 text-[#fb7185] text-[11px]">
                <Camera size={13} class="shrink-0" />
                <span>Seal_Lock_Closeup.jpg</span>
              </div>
              <div class="text-[11px] text-[#cbd5e1]">
                Engraved Lock: <strong class="text-[#fb7185]">SL-849207</strong>
              </div>
              <div class="text-[10px] text-[#94a3b8]">Physical bolt seal prioritized</div>
            </div>
          </div>
        </div>
      {:else if activeStep === 1}
        <div class="bg-[#0f1c3d] border border-[rgba(244,63,94,0.45)] p-3.5 flex flex-col gap-3 font-mono text-xs">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2 text-[#34d399]">
              <CheckCircle2 size={14} class="shrink-0" />
              <span>ISO 6346: CBDU4829105 (Valid Check-Digit)</span>
            </div>
          </div>
          <div class="p-3 bg-[rgba(244,63,94,0.14)] border border-[rgba(244,63,94,0.5)] flex flex-col gap-1.5">
            <div class="flex items-center gap-2 text-[#fda4af] font-bold">
              <AlertTriangle size={14} class="shrink-0 text-[#fb7185]" />
              <span>{m.drayage_demo_alert_title()}</span>
            </div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-[#e2e8f0]">
              <span>Booking: <strong class="text-white">SL-84920<span class="px-1 bg-[#22439c] text-white">1</span></strong></span>
              <span>Physical Lock: <strong class="text-[#fda4af]">SL-84920<span class="px-1 bg-[#f43f5e] text-white">7</span></strong></span>
            </div>
            <p class="font-sans text-xs text-[#fecdd3] leading-relaxed">
              {m.drayage_demo_alert_desc()}
            </p>
          </div>
        </div>
      {:else if activeStep === 2}
        <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.25)] p-3.5 flex flex-col gap-2.5">
          <div class="flex items-center justify-between gap-2 font-mono text-[11px]">
            <span class="text-[#93c5fd] font-semibold">DISPATCH_MASTER.XLSX / TMS SYNC</span>
            <span class="inline-flex items-center gap-1 text-[#34d399]">
              <CheckCircle2 size={12} class="shrink-0" />
              <span>VERIFIED</span>
            </span>
          </div>
          <div class="overflow-x-auto max-w-full">
            <table class="w-full text-left font-mono text-[11px] border-collapse min-w-[440px]">
              <thead>
                <tr class="border-b border-[rgba(74,144,226,0.3)] text-[#94a3b8]">
                  <th class="py-1.5 pr-3">Booking</th>
                  <th class="py-1.5 pr-3">Container</th>
                  <th class="py-1.5 pr-3">Seal</th>
                  <th class="py-1.5 pr-3">Depot</th>
                  <th class="py-1.5">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr class="text-white bg-[rgba(16,185,129,0.1)]">
                  <td class="py-2 pr-3">BK-2612-88410</td>
                  <td class="py-2 pr-3 font-semibold text-[#93c5fd]">CBDU4829105</td>
                  <td class="py-2 pr-3 font-semibold text-[#34d399]">SL-849201</td>
                  <td class="py-2 pr-3">STD-TERMINAL-2</td>
                  <td class="py-2 text-[#34d399] font-semibold">Verified</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      {:else}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-[11px]">
          <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.25)] p-3 flex flex-col gap-2 min-w-0">
            <div class="text-[#93c5fd] font-semibold">OUTLOOK REPLY-ALL DRAFT</div>
            <div class="flex items-center gap-1.5 text-[#34d399] truncate">
              <Paperclip size={12} class="shrink-0" />
              <span class="truncate">EIR_CBDU4829105.jpg</span>
            </div>
            <div class="flex items-center gap-1.5 text-[#34d399] truncate">
              <Paperclip size={12} class="shrink-0" />
              <span class="truncate">Seal_CBDU4829105.jpg</span>
            </div>
            <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-[rgba(74,144,226,0.2)]">
              <span class="line-through text-[#fb7185] truncate">Internal_Driver_Cost_Dec.xlsx</span>
              <span class="px-1.5 py-0.5 text-[10px] rounded bg-[rgba(244,63,94,0.2)] text-[#fda4af] shrink-0">
                {m.drayage_demo_stripped_badge()}
              </span>
            </div>
          </div>
          <div class="bg-[#0f1c3d] border border-[rgba(74,144,226,0.25)] p-3 flex flex-col gap-2 min-w-0">
            <div class="text-[#93c5fd] font-semibold">1-SECOND PHOTO VAULT</div>
            <div class="flex items-center gap-2 px-2.5 py-1.5 bg-[#0a1329] border border-[#60a5fa]">
              <Search size={12} class="text-[#60a5fa] shrink-0" />
              <span class="text-white font-semibold">9105</span>
              <span class="ml-auto text-[10px] text-[#34d399]">0.4s</span>
            </div>
            <p class="font-sans text-xs text-[#cbd5e1] leading-snug">
              {m.drayage_demo_vault_caption()}
            </p>
          </div>
        </div>
      {/if}
    </div>
  {/if}
</div>
