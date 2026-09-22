# 005 — Stabilize SVG Component Transform Origin and Fix Telemetry Ping Indicator

- **Status**: DONE
- **Commit**: 2a1620c
- **Severity**: MEDIUM
- **Category**: Physicality & Purpose
- **Estimated scope**: 2 files (`src/lib/components/LabGlasswareBlueprint.svelte`, `src/routes/products/rustsale/+page.svelte`)

## Problem

1. In `src/lib/components/LabGlasswareBlueprint.svelte:218, 290, 356, 431, 497`, interactive SVG glassware modules (Erlenmeyer Flask, Vigreux Column, Graham Condenser, Separatory Funnel, Gas Trap) apply `class="cursor-pointer transition-transform duration-200 hover:scale-[1.02]"`.
   In SVG specifications, CSS `transform` on `<g>` elements defaults to the SVG canvas origin `(0, 0)` unless `transform-box: fill-box` and `transform-origin: center` are explicitly declared. Without these properties, browsers scale the group from the canvas top-left, causing individual glassware vessels to skew and jump diagonally across the coordinate grid when hovered.
2. In `src/routes/products/rustsale/+page.svelte:259`, the telemetry connection badge uses a single standalone span with `animate-ping`:
   `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>`
   In Tailwind CSS, `animate-ping` scales an element to 2x and fades its opacity to 0. Because there is no persistent inner anchor dot, the indicator vanishes completely for several hundred milliseconds during every cycle, creating an erratic blinking and glitching effect rather than a calm radar heartbeat.

Current code verbatim:

```svelte
<!-- src/lib/components/LabGlasswareBlueprint.svelte:218 -->
<g 
  class="cursor-pointer transition-transform duration-200 hover:scale-[1.02]"
  onmouseenter={() => activeItem = 'flask'}
  onmouseleave={() => activeItem = null}
>
```

```svelte
<!-- src/routes/products/rustsale/+page.svelte:258-261 -->
<span class="text-emerald-400 font-bold flex items-center gap-1.5">
  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
  CONNECTED (TOKIO_RUST)
</span>
```

## Target

1. Scoped SVG transformation styling in `LabGlasswareBlueprint.svelte`:
   Define an explicit class that locks the transformation coordinate space to each group's local bounding box:
   ```css
   .glassware-module {
     transform-box: fill-box;
     transform-origin: center;
     transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
   }
   .glassware-module:hover {
     transform: scale(1.025);
   }
   ```
   Each apparatus will zoom smoothly from its own center of mass, staying locked to its coordinate baseline.

2. Dual-layer status heartbeat in `src/routes/products/rustsale/+page.svelte:259`:
   ```svelte
   <span class="text-emerald-400 font-bold flex items-center gap-2">
     <span class="relative flex h-2 w-2 items-center justify-center">
       <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
       <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
     </span>
     CONNECTED (TOKIO_RUST)
   </span>
   ```
   The inner emerald core remains solid and sharp, while the outer pulse wave smoothly expands and fades.

## Repo conventions to follow

- SVG blueprint layouts follow the 32px coordinate system defined in [`docs/CP.md`](file:///home/arch/Project/creditbird-website/docs/CP.md).
- Status badges utilize brand semantic colors (`var(--cb-emerald-500)` or Tailwind `emerald-400`).

## Steps

1. In `src/lib/components/LabGlasswareBlueprint.svelte`:
   - Add a `<style>` block at the bottom of the component (or apply utility styles):
     ```svelte
     <style>
       .glassware-module {
         transform-box: fill-box;
         transform-origin: center;
         transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
       }
       .glassware-module:hover {
         transform: scale(1.025);
       }
     </style>
     ```
   - Replace `class="cursor-pointer transition-transform duration-200 hover:scale-[1.02]"` with `class="glassware-module cursor-pointer"` on lines 218, 290, 356, 431, and 497.
2. In `src/routes/products/rustsale/+page.svelte:259`:
   - Replace the single `<span class="... animate-ping">` with the dual-layer anchor structure:
     ```svelte
     <span class="relative flex h-2 w-2 items-center justify-center shrink-0">
       <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
       <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
     </span>
     ```

## Boundaries

- Do NOT alter the SVG vector paths (`d="..."`), gradients, or coordinate ticks.
- Do NOT modify the telemetry text or connection status string.

## Verification

- **Mechanical**:
  - Run `bun run check` to verify valid markup and style rules.
- **Feel check**:
  - Open the Scent Marketing page or schematic viewer (`LabGlasswareBlueprint`):
    - Hover over each glass apparatus (Flask, Condenser, Column): each item scales precisely from its own center, with zero lateral or diagonal drift.
  - Open `/products/rustsale`:
    - Observe the "CONNECTED (TOKIO_RUST)" badge: the green dot remains constantly visible, broadcasting a subtle emerald radar pulse outward without flickering out of existence.
- **Done when**: SVG groups scale in-place with `transform-box: fill-box` and the telemetry badge has a persistent illuminated core.
