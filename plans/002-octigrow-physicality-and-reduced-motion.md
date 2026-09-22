# 002 — Fix OctiGrow Scale Physicality and Inverted Reduced Motion Handling

- **Status**: DONE
- **Commit**: 2a1620c
- **Severity**: HIGH
- **Category**: Physicality & Accessibility
- **Estimated scope**: 2 files (`src/styles/tokens.css`, `src/app.css`)

## Problem

1. `src/styles/tokens.css:386-398` defines `@keyframes octiGrow` using `transform: scaleY(0)` at keyframe 0%. Per AUDIT.md category 3: "Never scale(0) — nothing in the real world appears from nothing. Target: scale(0.9–0.97) + opacity: 0" (or for directional bar charts, an initial minimal mass `scaleY(0.08)` paired with an `opacity: 0` fade). Starting from `scaleY(0)` produces a geometric pop that defies mass and spatial consistency.
2. `src/styles/tokens.css:764-769` contains an inverted accessibility implementation:
   ```css
   @media (prefers-reduced-motion: reduce) {
     .strict-grid,
     .strict-grid:after {
       background-image: none !important;
     }
   }
   ```
   The `.strict-grid` background is a static, non-moving hairline millimeter coordinate pattern fundamental to the brand aesthetic. Removing it breaks the architectural layout and violates Formance Parity ([docs/CP.md](file:///home/arch/Project/creditbird-website/docs/CP.md)). Meanwhile, the actual dynamic animations (`.octi-grow` in `tokens.css` and `.circuit-pulse` in `app.css`) continue running indefinitely with zero reduced-motion handling.

Current code verbatim:

```css
/* src/styles/tokens.css:386-398 */
/* Octi-Grow Bar Chart Animation (Formance Parity) */
@keyframes octiGrow {
  0% {
    transform: scaleY(0);
  }
  100% {
    transform: scaleY(1);
  }
}

.octi-grow {
  animation: octiGrow 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  transform-origin: bottom;
}
```

```css
/* src/styles/tokens.css:764-770 */
@media (prefers-reduced-motion: reduce) {
  .strict-grid,
  .strict-grid:after {
    background-image: none !important;
  }
}
```

```css
/* src/app.css:52-55 */
.circuit-pulse {
  stroke-dasharray: 6 6;
  animation: pulseDash 1.8s linear infinite;
}
```

## Target

1. Update `@keyframes octiGrow` to preserve physical mass:
```css
/* Octi-Grow Bar Chart Animation (Formance Parity & Physicality Compliant) */
@keyframes octiGrow {
  0% {
    transform: scaleY(0.08);
    opacity: 0;
  }
  100% {
    transform: scaleY(1);
    opacity: 1;
  }
}

.octi-grow {
  animation: octiGrow 0.5s var(--ease-spring, cubic-bezier(0.16, 1, 0.3, 1)) forwards;
  transform-origin: bottom;
}
```

2. Eliminate the erroneous grid deletion and implement genuine accessibility guards:
```css
/* src/styles/tokens.css */
@media (prefers-reduced-motion: reduce) {
  .octi-grow {
    animation: none !important;
    transform: scaleY(1) !important;
    opacity: 1 !important;
  }
}
```

```css
/* src/app.css */
@media (prefers-reduced-motion: reduce) {
  .circuit-pulse {
    animation: none !important;
    stroke-dashoffset: 0 !important;
  }
}
```

## Repo conventions to follow

- Keyframes in `src/styles/tokens.css` use camelCase or kebab-case matching existing conventions (`octiGrow`, `pulseDash`).
- Global tokens from `tokens.css` are imported into `src/app.css:1`.
- Grid lines in `strict-grid` must remain intact across all themes and preference settings per [docs/CP.md](file:///home/arch/Project/creditbird-website/docs/CP.md).

## Steps

1. In `src/styles/tokens.css:386-398`, replace `transform: scaleY(0);` with `transform: scaleY(0.08); opacity: 0;` and add `opacity: 1;` at 100%. Adjust duration from `0.65s` to `0.5s`.
2. In `src/styles/tokens.css:764-770`, remove `.strict-grid, .strict-grid:after { background-image: none !important; }`. Replace it with reduced-motion rules that neutralize `.octi-grow`.
3. In `src/app.css:52-55`, append `@media (prefers-reduced-motion: reduce) { .circuit-pulse { animation: none !important; } }`.

## Boundaries

- Do NOT remove `.strict-grid` coordinate styles.
- Do NOT modify the data structures or calculations inside [`ReconciliationSection.svelte`](file:///home/arch/Project/creditbird-website/src/lib/components/ReconciliationSection.svelte).
- Do NOT change the layout or sizing of the bar charts.

## Verification

- **Mechanical**:
  - Run `bun run check` to verify styles parse cleanly with 0 errors.
- **Feel check**:
  - Visit the Operations Reconciliation section (`/#operations-audit`).
  - Reload the page: the bars should smoothly rise with spring elasticity without popping from a zero-height hairline.
  - In DevTools Rendering tab, enable `Emulate CSS media feature prefers-reduced-motion: reduce`:
    - Confirm the static coordinate grid background remains visible.
    - Confirm the bars immediately render at full height without animation.
    - Confirm the `.circuit-pulse` animated dashed lines stop moving and remain static.
- **Done when**: `scaleY(0)` is completely removed from CSS, static grids are preserved under reduced-motion, and active motion properly halts when reduced-motion is requested.
