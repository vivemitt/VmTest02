import {isServer} from 'lit';

/**
 * Shared configuration for the Employee 360 data services.
 *
 * DATA_SOURCE is 'mock' everywhere in this build: no ServiceNow tables or
 * AI endpoints are called. The UI shows a "Demo data" indicator whenever
 * this is 'mock' so simulated behaviour is never presented as a live
 * platform integration.
 */
export const DATA_SOURCE = 'mock';

const state = {failNext: false, latency: true};

/** Demo-only switch (Preferences → "Simulate network errors") to exercise error states. */
export function setSimulatedFailures(enabled) {
  state.failNext = Boolean(enabled);
}

export function simulatedFailuresEnabled() {
  return state.failNext;
}

/**
 * Simulated network round-trip. Skipped during SSR so server rendering
 * stays fast; on the client it gives loading states something real to show.
 */
export async function roundTrip(ms = 450) {
  if (isServer || !state.latency) return;
  await new Promise(resolve => setTimeout(resolve, ms));
  if (state.failNext) {
    const err = new Error('Simulated network error');
    err.simulated = true;
    throw err;
  }
}

/** Date helpers — local calendar dates as YYYY-MM-DD, resolved at fetch time. */
export function isoFromOffset(days, base = new Date()) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

let seq = 1000;
export function nextNumber(prefix) {
  seq += 1;
  return `${prefix}00${42000 + seq}`;
}
