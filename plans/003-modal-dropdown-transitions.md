# 003 — Replace Dead Animate-In Classes with Fluid Svelte Transitions for Modal and Dropdowns

- **Status**: DONE
- **Commit**: 2a1620c
- **Severity**: HIGH
- **Category**: Cohesion & Interruptibility
- **Estimated scope**: 3 files (`src/lib/components/DemoModal.svelte`, `src/lib/components/LanguageSwitcher.svelte`, `src/lib/components/LabGlasswareBlueprint.svelte`)

## Problem

`tailwindcss-animate` is not installed in this repository. Despite this, three key interactive components attempt to use shadcn/ui-style Tailwind animate classes (`animate-in`, `fade-in`, `zoom-in-95`, `slide-in-from-bottom-1`). In the browser, these classes evaluate to empty, inert strings.

As a result:
1. `src/lib/components/DemoModal.svelte:189` hard-snaps into view instantaneously with 0ms transition when opened, and vanishes without an exit transition when closed.
2. `src/lib/components/LanguageSwitcher.svelte:78` pops into existence instantaneously with zero directional origin or easing.
3. `src/lib/components/LabGlasswareBlueprint.svelte:573` technical tooltip card pops onto the screen abruptly when hovering over glassware SVG elements.

Current code verbatim:

```svelte
<!-- src/lib/components/DemoModal.svelte:187-194 -->
{#if isOpen}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
    role="dialog"
    aria-modal="true"
  >
    <!-- Modal Card -->
    <div class="relative w-full max-w-lg bg-white border border-[#cbd5e1] rounded-xl shadow-[0_24px_70px_rgba(0,0,0,0.22)] overflow-hidden text-left max-h-[92vh] flex flex-col">
```

```svelte
<!-- src/lib/components/LanguageSwitcher.svelte:76-79 -->
    {#if isOpen}
      <div 
        class="absolute right-0 mt-1.5 w-64 rounded-lg bg-white shadow-xl border border-[#e2e8f0] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 grid-ring"
      >
```

```svelte
<!-- src/lib/components/LabGlasswareBlueprint.svelte:573 -->
        <div class="absolute bottom-1 left-3 right-3 bg-[#0c1633]/95 backdrop-blur-sm text-white px-3 py-1 font-mono text-[10px] flex items-center justify-between border border-[rgba(96,165,250,0.4)] shadow-lg animate-in fade-in slide-in-from-bottom-1 duration-150 z-10">
```

## Target

Leverage native Svelte 5 transitions (`svelte/transition` and `svelte/easing`) without adding any external NPM dependencies.

1. In `DemoModal.svelte`:
   - Backdrop overlay: `transition:fade={{ duration: 180, easing: cubicOut }}`.
   - Modal dialog card: `transition:scale={{ duration: 220, start: 0.96, opacity: 0, easing: cubicOut }}`.
   - Per AUDIT.md category 3: "Modals are exempt — they appear centered; `transform-origin: center` is correct there."

2. In `LanguageSwitcher.svelte`:
   - Dropdown card: `transition:scale={{ duration: 160, start: 0.95, opacity: 0, easing: cubicOut }}` with `style="transform-origin: top right;"`.
   - Chevron icon: keep `transition-transform duration-200` synchronized with state.

3. In `LabGlasswareBlueprint.svelte`:
   - Tooltip inspector bar: `transition:fly={{ duration: 150, y: 6, opacity: 0, easing: cubicOut }}`.

## Repo conventions to follow

- Svelte components in this repo use Svelte 5 Runes mode (`$state`, `$derived`, `$props`, `$effect`).
- Standard transitions are imported directly from `'svelte/transition'` and `'svelte/easing'`.
- All modal scroll-lock logic and keyboard Escape handlers already reside in [`DemoModal.svelte`](file:///home/arch/Project/creditbird-website/src/lib/components/DemoModal.svelte) conforming to `[IB-06]`.

## Steps

1. In `src/lib/components/DemoModal.svelte`:
   - Add imports to `<script>`:
     ```typescript
     import { fade, scale } from 'svelte/transition';
     import { cubicOut } from 'svelte/easing';
     ```
   - On the outer backdrop `div` (line 188), remove `animate-in fade-in duration-200` and attach `transition:fade={{ duration: 180, easing: cubicOut }}`.
   - On the inner card `div` (line 194), attach `transition:scale={{ duration: 220, start: 0.96, opacity: 0, easing: cubicOut }}`.
2. In `src/lib/components/LanguageSwitcher.svelte`:
   - Add imports to `<script>`:
     ```typescript
     import { scale } from 'svelte/transition';
     import { cubicOut } from 'svelte/easing';
     ```
   - On the dropdown menu `div` (line 78), remove `animate-in fade-in zoom-in-95 duration-100` and attach `transition:scale={{ duration: 160, start: 0.95, opacity: 0, easing: cubicOut }}` with `style="transform-origin: top right;"`.
3. In `src/lib/components/LabGlasswareBlueprint.svelte`:
   - Add imports to `<script>`:
     ```typescript
     import { fly } from 'svelte/transition';
     import { cubicOut } from 'svelte/easing';
     ```
   - On the tooltip `div` (line 573), remove `animate-in fade-in slide-in-from-bottom-1 duration-150` and attach `transition:fly={{ duration: 150, y: 6, opacity: 0, easing: cubicOut }}`.

## Boundaries

- Do NOT install `tailwindcss-animate` or any external package.
- Do NOT alter the form submission logic, Turnstile captcha, or error states in [`DemoModal.svelte`](file:///home/arch/Project/creditbird-website/src/lib/components/DemoModal.svelte).
- Do NOT change modal z-indexes or color values.

## Verification

- **Mechanical**:
  - Run `bun run check` to verify clean Svelte compiler output.
- **Feel check**:
  - Click "Nhận Tư Vấn Kỹ Thuật" to open `DemoModal`:
    - Confirm the backdrop smoothly fades in over 180ms.
    - Confirm the modal card emerges smoothly with subtle 0.96 -> 1.0 physical scaling.
    - Press `Escape` or click backdrop: confirm the modal dismisses smoothly without hard clipping.
  - Click the Language Switcher in the top navbar:
    - Confirm the dropdown expands naturally from its top-right anchor point rather than popping.
  - Hover over the glassware schematic items in the Scent marketing section:
    - Confirm the technical readout card floats up into place smoothly without flicker.
- **Done when**: All dead `animate-in` classes are eliminated and replaced by working Svelte transitions with smooth entry and exit choreography.
