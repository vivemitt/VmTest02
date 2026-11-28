import {css} from 'lit';

/**
 * Employee 360 design tokens.
 *
 * Every component adopts this sheet first so the palette, radii, shadows and
 * motion curves resolve identically in every shadow root. Raw color values
 * live ONLY here (custom-property definition sites); components consume them
 * through var(--e360-*) and derive tints with color-mix().
 */
export const tokens = css`
  :host {
    /* Surfaces */
    --e360-bg: #f7f7fb;
    --e360-surface: #ffffff;
    --e360-surface-2: #fbfaff;
    --e360-glass: rgba(255, 255, 255, 0.72);
    --e360-glass-strong: rgba(255, 255, 255, 0.86);
    --e360-glass-dark: rgba(23, 21, 58, 0.42);
    --e360-scrim: rgba(17, 15, 46, 0.38);
    --e360-white: #ffffff;
    --e360-white-70: rgba(255, 255, 255, 0.7);
    --e360-white-30: rgba(255, 255, 255, 0.3);
    --e360-white-16: rgba(255, 255, 255, 0.16);

    /* Ink */
    --e360-ink: #17153a;
    --e360-ink-2: #4a4870;
    --e360-ink-3: #77759a;
    --e360-ink-4: #a3a1bf;

    /* Lines */
    --e360-line: #eceaf6;
    --e360-line-strong: #dcd9ee;

    /* Brand */
    --e360-indigo-950: #141142;
    --e360-indigo-900: #1e1b4b;
    --e360-indigo-800: #2b2580;
    --e360-indigo-700: #3b32b8;
    --e360-indigo-600: #4f46e5;
    --e360-violet-500: #7c3aed;
    --e360-purple-400: #a855f7;
    --e360-lavender-300: #c4b5fd;
    --e360-lavender-200: #ddd6fe;
    --e360-lavender-100: #ede9fe;
    --e360-lavender-50: #f5f3ff;
    --e360-amber-500: #f59e0b;
    --e360-amber-400: #fbbf24;
    --e360-amber-100: #fef3c7;

    /* Semantic */
    --e360-success: #10b981;
    --e360-success-ink: #047857;
    --e360-warning: #f59e0b;
    --e360-warning-ink: #b45309;
    --e360-danger: #ef4444;
    --e360-danger-ink: #b91c1c;
    --e360-info: #3b82f6;
    --e360-info-ink: #1d4ed8;
    --e360-neutral: #94a3b8;
    --e360-neutral-ink: #475569;

    /* Identity palette (carousel / categories / map zones) */
    --e360-teal: #0ea5a4;
    --e360-cyan: #22d3ee;
    --e360-orange: #f97316;
    --e360-pink: #ec4899;
    --e360-rose: #f43f5e;
    --e360-blue: #2563eb;
    --e360-sky: #0ea5e9;
    --e360-emerald: #10b981;
    --e360-slate: #64748b;

    /* Elevation */
    --e360-shadow-xs: 0 1px 2px rgba(23, 21, 58, 0.06);
    --e360-shadow-sm: 0 1px 2px rgba(23, 21, 58, 0.05),
      0 2px 8px -2px rgba(30, 27, 75, 0.08);
    --e360-shadow-md: 0 10px 28px -10px rgba(30, 27, 75, 0.18),
      0 2px 6px -2px rgba(30, 27, 75, 0.06);
    --e360-shadow-lg: 0 28px 56px -20px rgba(30, 27, 75, 0.34),
      0 6px 16px -8px rgba(30, 27, 75, 0.12);
    --e360-shadow-glow: 0 18px 40px -14px rgba(79, 70, 229, 0.55);
    --e360-ring: 0 0 0 3px rgba(124, 58, 237, 0.35);

    /* Shape */
    --e360-radius-xs: 8px;
    --e360-radius-sm: 12px;
    --e360-radius: 16px;
    --e360-radius-lg: 20px;
    --e360-radius-pill: 999px;

    /* Motion */
    --e360-ease: cubic-bezier(0.22, 0.7, 0.2, 1);
    --e360-ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
    --e360-dur-fast: 160ms;
    --e360-dur: 280ms;
    --e360-dur-slow: 620ms;

    /* Type */
    --e360-font: 'Inter', 'ServiceNow Sans', ui-sans-serif, system-ui,
      -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;

    font-family: var(--e360-font);
    color: var(--e360-ink);
    -webkit-font-smoothing: antialiased;
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      --e360-dur-fast: 0ms;
      --e360-dur: 0ms;
      --e360-dur-slow: 0ms;
    }
  }
`;

/**
 * Shared UI primitives (buttons, chips, badges, inputs, skeletons).
 * Class names use the `e-` prefix so they never collide with DaisyUI
 * component names.
 */
export const ui = css`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  h1,
  h2,
  h3,
  h4,
  p {
    margin: 0;
  }

  .e-eyebrow {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--e360-violet-500);
  }

  .e-section-title {
    font-size: clamp(20px, 2.2vw, 26px);
    font-weight: 650;
    letter-spacing: -0.02em;
    color: var(--e360-ink);
  }

  .e-section-sub {
    font-size: 14px;
    color: var(--e360-ink-3);
    margin-top: 4px;
  }

  .e-card {
    background: var(--e360-surface);
    border: 1px solid var(--e360-line);
    border-radius: var(--e360-radius-lg);
    box-shadow: var(--e360-shadow-sm);
  }

  /* Buttons */
  .e-btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 38px;
    padding: 0 16px;
    border-radius: var(--e360-radius-pill);
    border: 1px solid transparent;
    font: inherit;
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    text-decoration: none;
    transition: transform var(--e360-dur-fast) var(--e360-ease),
      box-shadow var(--e360-dur) var(--e360-ease),
      background-color var(--e360-dur) var(--e360-ease),
      color var(--e360-dur) var(--e360-ease),
      border-color var(--e360-dur) var(--e360-ease);
  }
  .e-btn:active {
    transform: scale(0.97);
  }
  .e-btn:disabled,
  .e-btn[aria-disabled='true'] {
    opacity: 0.55;
    cursor: not-allowed;
    transform: none;
  }
  .e-btn-primary {
    background: linear-gradient(
      135deg,
      var(--e360-indigo-600),
      var(--e360-violet-500)
    );
    color: var(--e360-white);
    box-shadow: var(--e360-shadow-glow);
  }
  .e-btn-primary:hover:not(:disabled) {
    box-shadow: 0 22px 44px -14px var(--e360-indigo-600);
  }
  .e-btn-secondary {
    background: var(--e360-lavender-50);
    color: var(--e360-indigo-700);
    border-color: var(--e360-lavender-200);
  }
  .e-btn-secondary:hover:not(:disabled) {
    background: var(--e360-lavender-100);
  }
  .e-btn-ghost {
    background: transparent;
    color: var(--e360-ink-2);
  }
  .e-btn-ghost:hover:not(:disabled) {
    background: var(--e360-lavender-50);
    color: var(--e360-indigo-700);
  }
  .e-btn-danger {
    background: color-mix(in srgb, var(--e360-danger) 10%, var(--e360-white));
    color: var(--e360-danger-ink);
    border-color: color-mix(in srgb, var(--e360-danger) 25%, transparent);
  }
  .e-btn-sm {
    min-height: 32px;
    padding: 0 12px;
    font-size: 12.5px;
  }
  .e-icon-btn {
    appearance: none;
    display: inline-grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: var(--e360-radius-pill);
    border: 1px solid transparent;
    background: transparent;
    color: var(--e360-ink-2);
    cursor: pointer;
    transition: background-color var(--e360-dur) var(--e360-ease),
      color var(--e360-dur) var(--e360-ease),
      transform var(--e360-dur-fast) var(--e360-ease);
  }
  .e-icon-btn:hover {
    background: var(--e360-lavender-50);
    color: var(--e360-indigo-700);
  }
  .e-icon-btn:active {
    transform: scale(0.94);
  }

  :is(button, a, input, select, textarea, [tabindex]):focus-visible {
    outline: 2px solid var(--e360-violet-500);
    outline-offset: 2px;
  }

  /* Chips & badges */
  .e-chip {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 0 12px;
    border-radius: var(--e360-radius-pill);
    border: 1px solid var(--e360-line-strong);
    background: var(--e360-surface);
    color: var(--e360-ink-2);
    font: inherit;
    font-size: 12.5px;
    font-weight: 550;
    cursor: pointer;
    transition: all var(--e360-dur) var(--e360-ease);
  }
  .e-chip:hover {
    border-color: var(--e360-lavender-300);
    color: var(--e360-indigo-700);
  }
  .e-chip[aria-pressed='true'],
  .e-chip[aria-checked='true'],
  .e-chip[aria-selected='true'] {
    background: var(--e360-indigo-900);
    border-color: var(--e360-indigo-900);
    color: var(--e360-white);
  }

  .e-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 22px;
    padding: 0 9px;
    border-radius: var(--e360-radius-pill);
    font-size: 11.5px;
    font-weight: 600;
    white-space: nowrap;
    --tone: var(--e360-neutral);
    --tone-ink: var(--e360-neutral-ink);
    background: color-mix(in srgb, var(--tone) 14%, var(--e360-white));
    color: var(--tone-ink);
  }
  .e-badge::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--tone);
  }
  .e-badge.plain::before {
    display: none;
  }
  .tone-success {
    --tone: var(--e360-success);
    --tone-ink: var(--e360-success-ink);
  }
  .tone-warning {
    --tone: var(--e360-warning);
    --tone-ink: var(--e360-warning-ink);
  }
  .tone-danger {
    --tone: var(--e360-danger);
    --tone-ink: var(--e360-danger-ink);
  }
  .tone-info {
    --tone: var(--e360-info);
    --tone-ink: var(--e360-info-ink);
  }
  .tone-violet {
    --tone: var(--e360-violet-500);
    --tone-ink: var(--e360-indigo-700);
  }
  .tone-neutral {
    --tone: var(--e360-neutral);
    --tone-ink: var(--e360-neutral-ink);
  }

  /* Form fields */
  .e-field {
    display: grid;
    gap: 6px;
  }
  .e-label {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--e360-ink-2);
  }
  .e-input,
  .e-select,
  .e-textarea {
    width: 100%;
    min-height: 42px;
    padding: 10px 14px;
    border-radius: var(--e360-radius-sm);
    border: 1px solid var(--e360-line-strong);
    background: var(--e360-surface);
    color: var(--e360-ink);
    font: inherit;
    font-size: 14px;
    transition: border-color var(--e360-dur) var(--e360-ease),
      box-shadow var(--e360-dur) var(--e360-ease);
  }
  .e-textarea {
    min-height: 96px;
    resize: vertical;
  }
  .e-input:focus,
  .e-select:focus,
  .e-textarea:focus {
    outline: none;
    border-color: var(--e360-violet-500);
    box-shadow: var(--e360-ring);
  }
  .e-input[aria-invalid='true'],
  .e-select[aria-invalid='true'],
  .e-textarea[aria-invalid='true'] {
    border-color: var(--e360-danger);
  }
  .e-error {
    font-size: 12px;
    color: var(--e360-danger-ink);
  }
  .e-hint {
    font-size: 12px;
    color: var(--e360-ink-3);
  }

  /* Skeleton */
  .e-skeleton {
    position: relative;
    overflow: hidden;
    border-radius: var(--e360-radius-xs);
    background: var(--e360-lavender-50);
  }
  .e-skeleton::after {
    content: '';
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(
      90deg,
      transparent,
      var(--e360-white-70),
      transparent
    );
    animation: e-shimmer 1.4s infinite;
  }
  @keyframes e-shimmer {
    to {
      transform: translateX(100%);
    }
  }

  .e-spinner {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 2px solid currentColor;
    border-right-color: transparent;
    animation: e-spin 0.8s linear infinite;
  }
  @keyframes e-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .e-empty {
    display: grid;
    justify-items: center;
    gap: 8px;
    padding: 32px 16px;
    text-align: center;
    color: var(--e360-ink-3);
    font-size: 14px;
  }
  .e-empty-icon {
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: 16px;
    background: var(--e360-lavender-50);
    color: var(--e360-violet-500);
  }

  .e-alert {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border-radius: var(--e360-radius-sm);
    font-size: 13.5px;
    background: color-mix(in srgb, var(--e360-danger) 8%, var(--e360-white));
    color: var(--e360-danger-ink);
    border: 1px solid color-mix(in srgb, var(--e360-danger) 20%, transparent);
  }

  .e-avatar {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    font-size: 13px;
    font-weight: 650;
    color: var(--e360-white);
    background: linear-gradient(
      135deg,
      var(--av-a, var(--e360-indigo-600)),
      var(--av-b, var(--e360-purple-400))
    );
  }

  .e-text-break {
    overflow-wrap: anywhere;
    min-width: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .e-skeleton::after,
    .e-spinner {
      animation-duration: 2.4s;
    }
    .e-btn:active,
    .e-icon-btn:active {
      transform: none;
    }
  }

  @media (forced-colors: active) {
    .e-btn,
    .e-chip,
    .e-card,
    .e-badge {
      border: 1px solid CanvasText;
    }
    .e-chip[aria-pressed='true'],
    .e-chip[aria-checked='true'],
    .e-chip[aria-selected='true'] {
      outline: 2px solid Highlight;
    }
  }
`;
