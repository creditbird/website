# 004 — Sharpen Navbar Scroll Response and Smooth Mobile Drawer Transitions

- **Status**: DONE
- **Commit**: 2a1620c
- **Severity**: MEDIUM
- **Category**: Easing & Duration & Purpose
- **Estimated scope**: 1 file (`src/lib/components/Navbar.svelte`)

## Problem

1. `src/lib/components/Navbar.svelte:139` uses `duration-300 ease-in-out` for the sticky header show/hide translation on scroll. Because scroll direction changes are frequent and user-initiated, symmetrical `ease-in-out` starts too slowly, causing the header to feel gummy and lagging behind the user's scroll intent. Per AUDIT.md category 2: "Entering or exiting -> ease-out (starts fast, feels responsive)".
2. `src/lib/components/Navbar.svelte:350` and `Navbar.svelte:377` mount and unmount the mobile drawer menu and the software sub-accordion instantaneously (`{#if mobileMenuOpen}` and `{#if mobileSoftwareOpen}`). On mobile viewports, the menu pops onto the screen, causing abrupt layout shifts and jarring jumps.
3. Desktop dropdown panels (`activeDropdown === 'software'` and `activeDropdown === 'legal'`) in lines 189 and 284 appear with zero entrance animation.

Current code verbatim:

```svelte
<!-- src/lib/components/Navbar.svelte:139 -->
<header class="h-[72px] border-b border-[#e2e8f0] bg-white/95 backdrop-blur-md sticky top-0 z-50 transition-transform duration-300 ease-in-out {isHeaderVisible ? 'translate-y-0' : '-translate-y-[calc(100%+1px)]'} {isScrolledPastTop ? 'shadow-xs' : ''}">
```

```svelte
<!-- src/lib/components/Navbar.svelte:350 -->
  <!-- Mobile Drawer Menu -->
  {#if mobileMenuOpen}
    <div class="lg:hidden bg-white border-b border-[#e2e8f0] px-5 py-4 flex flex-col gap-4 shadow-xl {isScrolledPastTop ? 'max-h-[calc(100vh-72px)]' : 'max-h-[calc(100vh-110px)]'} overflow-y-auto">
```

```svelte
<!-- src/lib/components/Navbar.svelte:377 -->
        {#if mobileSoftwareOpen}
          <div class="flex flex-col gap-1 pt-1.5 pl-2">
```

## Target

1. Header scroll timing:
   - Duration reduced to `200ms`.
   - Easing shifted to strong custom ease-out: `cubic-bezier(0.23, 1, 0.32, 1)`.
   - Result: header immediately snaps upward on down-scroll and immediately slides downward on up-scroll.

2. Mobile drawer and accordion transitions:
   - Mobile menu drawer container: `transition:slide={{ duration: 220, easing: cubicOut }}`.
   - Mobile software accordion dropdown: `transition:slide={{ duration: 180, easing: cubicOut }}`.

3. Desktop dropdowns:
   - Software dropdown (`Navbar.svelte:191`): `transition:scale={{ duration: 160, start: 0.96, opacity: 0, easing: cubicOut }}` with `style="transform-origin: top left;"`.
   - Legal dropdown (`Navbar.svelte:286`): `transition:scale={{ duration: 160, start: 0.96, opacity: 0, easing: cubicOut }}` with `style="transform-origin: top right;"`.

## Repo conventions to follow

- Svelte 5 `<script>` block in `Navbar.svelte`.
- Import `slide`, `scale` from `'svelte/transition'` and `cubicOut` from `'svelte/easing'`.
- Header height must strictly remain `72px` and border-bottom hairline preserved.

## Steps

1. In `src/lib/components/Navbar.svelte`:
   - Import transitions at the top of the script:
     ```typescript
     import { slide, scale } from 'svelte/transition';
     import { cubicOut } from 'svelte/easing';
     ```
2. In `src/lib/components/Navbar.svelte:139`:
   - Replace `duration-300 ease-in-out` with:
     `duration-200 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]`
3. In `src/lib/components/Navbar.svelte:190-192` (Desktop Software dropdown):
   - Add `transition:scale={{ duration: 160, start: 0.96, opacity: 0, easing: cubicOut }}` and `style="transform-origin: top left;"`.
4. In `src/lib/components/Navbar.svelte:285-287` (Desktop Legal dropdown):
   - Add `transition:scale={{ duration: 160, start: 0.96, opacity: 0, easing: cubicOut }}` and `style="transform-origin: top right;"`.
5. In `src/lib/components/Navbar.svelte:350` (Mobile Drawer):
   - Add `transition:slide={{ duration: 220, easing: cubicOut }}` to the drawer container.
6. In `src/lib/components/Navbar.svelte:377` (Mobile Software Accordion):
   - Add `transition:slide={{ duration: 180, easing: cubicOut }}` to the accordion content container.

## Boundaries

- Do NOT change navigation links or routing logic (`localizeHref`).
- Do NOT alter the announcement bar above the header.
- Do NOT modify the dropdown trigger behavior (`onmouseenter`/`onmouseleave`).

## Verification

- **Mechanical**:
  - Run `bun run check` to verify TypeScript and Svelte template type consistency.
- **Feel check**:
  - On desktop:
    - Scroll down rapidly: header slides away decisively in 200ms without lingering.
    - Scroll up slightly: header reappears instantly with no perceptible delay.
    - Hover over "Phần mềm" and "Hồ sơ & Pháp lý": menus reveal with crisp, top-anchored 160ms micro-motion.
  - On mobile emulation (375px width):
    - Tap hamburger menu: drawer slides down smoothly without jumping.
    - Tap "_PHẦN MỀM": accordion expands smoothly downward.
- **Done when**: Navbar header scroll reaction is sub-250ms and mobile drawers glide with native Svelte slide easing.
