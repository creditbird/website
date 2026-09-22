# 001 — Consolidate Motion Tokens and Eliminate Transition-All on Buttons

- **Status**: DONE
- **Commit**: 2a1620c
- **Severity**: HIGH
- **Category**: Performance & Physicality & Tokens
- **Estimated scope**: 3 files (`src/styles/tokens.css`, `src/lib/components/CustomerStoriesSection.svelte`, `src/lib/components/TrustSection.svelte`)

## Problem

1. `src/styles/tokens.css:97-102` defines only `--ease-spring`. It lacks standardized design engineering tokens for `--ease-out` (entering/exiting), `--ease-in-out` (movement), and `--ease-drawer`. Consequently, components across the project fall back to browser-default symmetrical `ease` or ad-hoc Tailwind timing classes.
2. `src/styles/tokens.css:326` and `src/styles/tokens.css:358` apply `transition: all var(--duration-micro) var(--ease-spring)` on `.btn-cta-primary` and `.btn-cta-outline`. Per AUDIT.md category 5: `transition: all` is an anti-pattern that animates layout and paint properties off-GPU, causing micro-jank on hover and active states.
3. `src/styles/tokens.css:336-339` and `src/styles/tokens.css:368-370` implement active button feedback using `transform: translateY(1px)`. Per AUDIT.md category 3: physical buttons should compress (`scale(0.97)`) on `:active` rather than nudging downward like a mechanical key with 1px displacement.
4. Several components (`src/lib/components/CustomerStoriesSection.svelte:51`, `src/lib/components/TrustSection.svelte:57`) contain conflicting duplicate transition classes (`transition-all` and `transition-colors` on the exact same element).

Current code verbatim:

```css
/* src/styles/tokens.css:98-102 */
  /* Springs & Motion */
  --ease-spring: cubic-bezier(0.16, 1, 0.3, 1);
  --duration-micro: 150ms;
  --duration-snappy: 200ms;
  --duration-smooth: 350ms;
```

```css
/* src/styles/tokens.css:326-340 */
.btn-cta-primary {
  ...
  transition: all var(--duration-micro) var(--ease-spring);
  box-shadow: 0 1px 3px rgba(34, 67, 156, 0.2), 0 1px 2px rgba(0, 0, 0, 0.06);
}

.btn-cta-primary:hover {
  background-color: #1b367d;
  box-shadow: 0 4px 16px rgba(34, 67, 156, 0.28);
  transform: translateY(-1px);
}

.btn-cta-primary:active {
  background-color: #152c66;
  transform: translateY(1px);
}
```

```svelte
<!-- src/lib/components/CustomerStoriesSection.svelte:51 -->
class="relative inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-md text-sm ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 font-mono font-medium bg-[#22439c] text-white hover:bg-[#3287ff] px-8 h-9 uppercase self-center shadow-sm transition-colors"
```

## Target

Define standard UI curves from AUDIT.md in `src/styles/tokens.css`:
```css
  /* Motion Tokens (Emil Kowalski Design Engineering Standard) */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --ease-spring: cubic-bezier(0.16, 1, 0.3, 1);
  --duration-micro: 150ms;
  --duration-snappy: 200ms;
  --duration-smooth: 350ms;
```

Target CSS for `.btn-cta-primary` and `.btn-cta-outline`:
```css
.btn-cta-primary {
  ...
  transition: transform var(--duration-micro) var(--ease-out),
              background-color var(--duration-micro) ease,
              border-color var(--duration-micro) ease,
              box-shadow var(--duration-micro) ease;
  box-shadow: 0 1px 3px rgba(34, 67, 156, 0.2), 0 1px 2px rgba(0, 0, 0, 0.06);
}

.btn-cta-primary:hover {
  background-color: #1b367d;
  box-shadow: 0 4px 16px rgba(34, 67, 156, 0.28);
  transform: translateY(-1px);
}

.btn-cta-primary:active {
  background-color: #152c66;
  transform: scale(0.97);
  box-shadow: 0 1px 2px rgba(34, 67, 156, 0.2);
}

.btn-cta-outline {
  ...
  transition: transform var(--duration-micro) var(--ease-out),
              background-color var(--duration-micro) ease,
              border-color var(--duration-micro) ease,
              color var(--duration-micro) ease;
}

.btn-cta-outline:hover {
  border-color: var(--cb-cobalt-500, #22439c);
  color: var(--cb-cobalt-500, #22439c);
  background-color: rgba(34, 67, 156, 0.04);
  transform: translateY(-1px);
}

.btn-cta-outline:active {
  transform: scale(0.97);
}
```

Remove conflicting duplicate `transition-all` from button elements, keeping targeted `transition-colors`.

## Repo conventions to follow

- Tokens live in `src/styles/tokens.css` inside the `:root` block under Layer 1 primitives.
- Button components follow `.btn-cta-primary` and `.btn-cta-outline` class conventions.
- All units adhere to the 32px grid coordinate system (`--grid-unit`).

## Steps

1. In `src/styles/tokens.css:97-102`, replace the `/* Springs & Motion */` block with the complete set of standard tokens (`--ease-out`, `--ease-in-out`, `--ease-drawer`, `--ease-spring`, `--duration-micro`, `--duration-snappy`, `--duration-smooth`).
2. In `src/styles/tokens.css:326-340`, replace `transition: all ...` and `:active { transform: translateY(1px); }` with the targeted properties and `:active { transform: scale(0.97); }`.
3. In `src/styles/tokens.css:358-370`, replace `transition: all ...` and `:active { transform: translateY(1px); }` with targeted properties and `:active { transform: scale(0.97); }`.
4. In `src/lib/components/CustomerStoriesSection.svelte:51`, remove the redundant `transition-all` class so only `transition-colors` remains.
5. In `src/lib/components/TrustSection.svelte:57`, remove the redundant `transition-all` class so only `transition-colors` remains.

## Boundaries

- Do NOT change button height, font size, padding, or colors.
- Do NOT touch form inputs or navigation markup.
- Do NOT add external dependencies.

## Verification

- **Mechanical**:
  - Run `bun run check` to verify TypeScript and Svelte compilation succeeds with 0 errors.
- **Feel check**:
  - Hover over any `.btn-cta-primary` (e.g. Hero "Nhận Tư Vấn Kiến Trúc"): notice smooth 150ms elevation.
  - Click and hold: the button compresses smoothly by 3% (`scale(0.97)`) with physical tactile resistance.
  - In DevTools Animation panel (set to 25% speed), confirm no layout reflow is triggered by inspecting "Recalculate Style" in Performance trace.
- **Done when**: Buttons no longer have `transition: all`, compress on `:active`, and global tokens include `--ease-out`.
