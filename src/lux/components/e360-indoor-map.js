import {html, svg, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {availabilityMeta, deskStatusLabel, zoneLabel} from '../utils/labels.js';
import {bookDesk, bookRoom, planRoute} from '../services/workplace-service.js';
import {searchAll} from '../services/search-service.js';
import {prefersReducedMotion} from '../utils/format.js';

const TILT = 55;
const WALL = 24;
const PIN_TYPES = ['meeting', 'conference', 'cafeteria', 'wellness', 'reception', 'collab', 'quiet', 'restroom', 'elevator'];
const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.6;

function pct(v, total) {
  return `${(v / total) * 100}%`;
}

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

function timeOptions() {
  const out = [];
  for (let h = 8; h <= 18; h++) {
    ['00', '30'].forEach(m => out.push(`${String(h).padStart(2, '0')}:${m}`));
  }
  return out;
}

function addMinutes(t, mins) {
  const [h, m] = t.split(':').map(Number);
  const total = h * 60 + m + mins;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * IndoorMap — Digital Workplace Navigator.
 * CSS-3D isometric floor plates with extruded walls, billboard pins,
 * building/floor selectors, 2D/3D toggle, zoom/pan/rotate, search,
 * availability, room & desk booking, and multi-floor wayfinding.
 *
 * Sub-parts: BuildingSelector, FloorSelector, RoomDetailsPanel (in-panel).
 *
 * @fires e360:booked {booking}
 * @fires e360:open {type, id}
 * @fires e360:retry {section: 'workplace'}
 */
@customElement('e360-indoor-map')
export default class E360IndoorMap extends AIUXElement {
  static properties = {
    workplace: {attribute: false},
    people: {attribute: false},
    focus: {attribute: false},
    loading: {type: Boolean},
    error: {type: String},
    _building: {state: true},
    _floor: {state: true},
    _mode: {state: true},
    _zoom: {state: true},
    _pan: {state: true},
    _rot: {state: true},
    _sel: {state: true},
    _route: {state: true},
    _step: {state: true},
    _filter: {state: true},
    _showDesks: {state: true},
    _q: {state: true},
    _hits: {state: true},
    _panel: {state: true},
    _form: {state: true},
    _formErr: {state: true},
    _busy: {state: true},
    _booking: {state: true},
    _anim: {state: true},
    _floors: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      .sec-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 18px;
      }
      .shell {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 360px;
        gap: 16px;
      }
      .viewport {
        position: relative;
        height: 600px;
        border-radius: 26px;
        overflow: hidden;
        background: radial-gradient(120% 90% at 50% 0%, var(--e360-surface) 0%, var(--e360-lavender-50) 55%, var(--e360-lavender-100) 100%);
        border: 1px solid var(--e360-line);
        box-shadow: var(--e360-shadow-sm);
        cursor: grab;
        touch-action: none;
        outline: none;
      }
      .viewport:focus-visible {
        box-shadow: var(--e360-ring);
      }
      .viewport.panning {
        cursor: grabbing;
      }
      .viewport::before {
        content: '';
        position: absolute;
        inset: 0;
        background-image: radial-gradient(var(--e360-lavender-200) 1px, transparent 1px);
        background-size: 22px 22px;
        opacity: 0.6;
        pointer-events: none;
      }
      .camera {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        transition: transform 700ms var(--e360-ease);
        perspective: 1800px;
      }
      .panning .camera {
        transition: none;
      }
      .plate {
        position: relative;
        width: min(92%, 860px);
        aspect-ratio: 1000 / 600;
        transform-style: preserve-3d;
        transition: transform 800ms var(--e360-ease);
      }
      .plate.enter-up {
        animation: floorUp 650ms var(--e360-ease);
      }
      .plate.enter-down {
        animation: floorDown 650ms var(--e360-ease);
      }
      @keyframes floorUp {
        from {
          opacity: 0;
          translate: 0 60px;
        }
      }
      @keyframes floorDown {
        from {
          opacity: 0;
          translate: 0 -60px;
        }
      }
      .depth {
        position: absolute;
        inset: 0;
        border-radius: 22px;
        background: var(--e360-lavender-300);
        transform: translateZ(-16px);
        box-shadow: 0 40px 60px -20px var(--e360-indigo-800);
        opacity: 0.9;
      }
      .flat .depth {
        transform: none;
        opacity: 0;
      }
      svg.plan {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      .slab {
        fill: var(--e360-surface);
        stroke: var(--e360-line-strong);
        stroke-width: 2;
      }
      .corridor {
        fill: var(--e360-lavender-50);
      }
      .space {
        cursor: pointer;
        transition: opacity var(--e360-dur) var(--e360-ease);
      }
      .space rect {
        fill: color-mix(in srgb, var(--z) 16%, var(--e360-white));
        stroke: color-mix(in srgb, var(--z) 55%, var(--e360-white));
        stroke-width: 1.5;
        transition: fill var(--e360-dur) var(--e360-ease), stroke-width var(--e360-dur) var(--e360-ease);
      }
      .space:hover rect {
        fill: color-mix(in srgb, var(--z) 28%, var(--e360-white));
      }
      .space.workspace rect {
        fill: color-mix(in srgb, var(--z) 22%, var(--e360-white));
      }
      .space.dim {
        opacity: 0.28;
      }
      .space.sel rect {
        stroke: var(--z);
        stroke-width: 4;
        fill: color-mix(in srgb, var(--z) 34%, var(--e360-white));
      }
      .space.flash rect {
        animation: flash 1.4s var(--e360-ease) 2;
      }
      @keyframes flash {
        50% {
          fill: color-mix(in srgb, var(--z) 60%, var(--e360-white));
        }
      }
      .label {
        font-size: 13px;
        font-weight: 650;
        fill: var(--e360-ink);
        pointer-events: none;
      }
      .label.sub {
        font-size: 10.5px;
        font-weight: 500;
        fill: var(--e360-ink-3);
      }
      .desk rect {
        fill: var(--e360-surface);
        stroke: var(--e360-ink-4);
        stroke-width: 1;
      }
      .desk circle {
        stroke: var(--e360-white);
        stroke-width: 1.5;
      }
      .desk {
        cursor: pointer;
      }
      .desk.free circle {
        fill: var(--e360-success);
      }
      .desk.occupied circle {
        fill: var(--e360-neutral);
      }
      .desk.reserved circle {
        fill: var(--e360-amber-500);
      }
      .desk.sel rect {
        stroke: var(--e360-violet-500);
        stroke-width: 3;
      }
      .desk.me circle {
        fill: var(--e360-violet-500);
      }
      .route-line {
        fill: none;
        stroke: var(--e360-violet-500);
        stroke-width: 6;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-dasharray: 2 14;
        animation: march 1s linear infinite;
      }
      .route-glow {
        fill: none;
        stroke: color-mix(in srgb, var(--e360-violet-500) 22%, transparent);
        stroke-width: 18;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      @keyframes march {
        to {
          stroke-dashoffset: -16;
        }
      }
      .exit-mark {
        fill: var(--e360-danger);
      }

      /* Extruded walls (3D only) */
      .walls {
        position: absolute;
        inset: 0;
        transform-style: preserve-3d;
        pointer-events: none;
      }
      .room3d {
        position: absolute;
        transform-style: preserve-3d;
      }
      .wall {
        position: absolute;
        background: color-mix(in srgb, var(--z) 24%, transparent);
        border: 1px solid color-mix(in srgb, var(--z) 45%, transparent);
      }
      .wall.h {
        left: 0;
        width: 100%;
        height: ${WALL}px;
        transform-origin: top;
        transform: rotateX(90deg);
      }
      .wall.v {
        top: 0;
        height: 100%;
        width: ${WALL}px;
        transform-origin: left;
        transform: rotateY(-90deg);
      }
      .wall.t { top: 0; }
      .wall.b { top: 100%; }
      .wall.l { left: 0; }
      .wall.r { left: 100%; }
      .room3d.sel .wall {
        background: color-mix(in srgb, var(--z) 45%, transparent);
      }
      .room3d.dim {
        opacity: 0.25;
      }

      /* Pins */
      .pins {
        position: absolute;
        inset: 0;
        transform-style: preserve-3d;
        pointer-events: none;
      }
      .anchor {
        position: absolute;
        width: 0;
        height: 0;
        transform-style: preserve-3d;
        transform-origin: 0 0;
        transition: transform 800ms var(--e360-ease);
      }
      .pin {
        position: absolute;
        bottom: 0;
        left: 0;
        translate: -50% 0;
        pointer-events: auto;
        appearance: none;
        border: 0;
        padding: 0;
        background: none;
        cursor: pointer;
        display: grid;
        justify-items: center;
        gap: 2px;
        color: var(--e360-ink);
        font: inherit;
      }
      .pin .head {
        position: relative;
        display: grid;
        place-items: center;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: var(--e360-surface);
        color: var(--z);
        box-shadow: 0 6px 14px -6px var(--e360-indigo-900);
        border: 2px solid var(--z);
        transition: transform var(--e360-dur) var(--e360-ease-spring);
      }
      .pin:hover .head,
      .pin:focus-visible .head,
      .pin.sel .head {
        transform: scale(1.18) translateY(-3px);
      }
      .pin.sel .head {
        background: var(--z);
        color: var(--e360-white);
      }
      .pin .stem {
        width: 2px;
        height: 10px;
        background: var(--z);
      }
      .pin .avail {
        position: absolute;
        top: -3px;
        right: -3px;
        width: 11px;
        height: 11px;
        border-radius: 50%;
        border: 2px solid var(--e360-surface);
      }
      .avail.available { background: var(--e360-success); }
      .avail.soon { background: var(--e360-amber-500); }
      .avail.busy { background: var(--e360-danger); }
      .pin.dim {
        opacity: 0.25;
      }
      .you .head {
        background: var(--e360-violet-500);
        color: var(--e360-white);
        border-color: var(--e360-white);
      }
      .you .head::after {
        content: '';
        position: absolute;
        inset: -8px;
        border-radius: 50%;
        border: 2px solid var(--e360-violet-500);
        animation: pulse 1.8s var(--e360-ease) infinite;
      }
      .tag {
        font-size: 10.5px;
        font-weight: 650;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--e360-indigo-950);
        color: var(--e360-white);
        white-space: nowrap;
      }
      .dest .head {
        background: var(--e360-amber-500);
        border-color: var(--e360-white);
        color: var(--e360-white);
      }
      @keyframes pulse {
        from {
          transform: scale(0.7);
          opacity: 1;
        }
        to {
          transform: scale(1.6);
          opacity: 0;
        }
      }

      /* Overlaid controls */
      .ctl {
        position: absolute;
        z-index: 5;
        display: flex;
        gap: 6px;
      }
      .ctl.tl {
        top: 14px;
        left: 14px;
        flex-wrap: wrap;
        right: 120px;
      }
      .ctl.tr {
        top: 14px;
        right: 14px;
        flex-direction: column;
      }
      .ctl.bl {
        bottom: 14px;
        left: 14px;
        right: 14px;
        flex-wrap: wrap;
      }
      .seg {
        display: inline-flex;
        padding: 4px;
        gap: 2px;
        border-radius: 999px;
        background: var(--e360-glass-strong);
        backdrop-filter: blur(12px);
        border: 1px solid var(--e360-line);
        box-shadow: var(--e360-shadow-sm);
      }
      .seg button {
        appearance: none;
        border: 0;
        background: transparent;
        font: inherit;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--e360-ink-2);
        padding: 6px 12px;
        border-radius: 999px;
        cursor: pointer;
        transition: all var(--e360-dur) var(--e360-ease);
      }
      .seg button[aria-pressed='true'] {
        background: var(--e360-indigo-900);
        color: var(--e360-white);
      }
      .tool {
        width: 38px;
        height: 38px;
        background: var(--e360-glass-strong);
        backdrop-filter: blur(12px);
        border: 1px solid var(--e360-line);
        box-shadow: var(--e360-shadow-sm);
      }
      .floors {
        position: absolute;
        z-index: 5;
        left: 14px;
        top: 50%;
        transform: translateY(-50%);
        display: grid;
        gap: 6px;
        padding: 6px;
        border-radius: 18px;
        background: var(--e360-glass-strong);
        backdrop-filter: blur(12px);
        border: 1px solid var(--e360-line);
        box-shadow: var(--e360-shadow-sm);
      }
      .floors button {
        appearance: none;
        width: 44px;
        height: 36px;
        border-radius: 12px;
        border: 0;
        font: inherit;
        font-weight: 700;
        font-size: 13px;
        color: var(--e360-ink-2);
        background: transparent;
        cursor: pointer;
        position: relative;
        transition: all var(--e360-dur) var(--e360-ease);
      }
      .floors button:hover {
        background: var(--e360-lavender-50);
      }
      .floors button[aria-pressed='true'] {
        background: linear-gradient(135deg, var(--e360-indigo-600), var(--e360-violet-500));
        color: var(--e360-white);
        box-shadow: var(--e360-shadow-glow);
      }
      .floors .route-dot {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--e360-amber-500);
      }
      .floors small {
        font-size: 10px;
        font-weight: 600;
        color: var(--e360-ink-3);
        text-align: center;
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .legend button {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border: 1px solid var(--e360-line);
        background: var(--e360-glass-strong);
        backdrop-filter: blur(12px);
        font: inherit;
        font-size: 11.5px;
        font-weight: 600;
        color: var(--e360-ink-2);
        padding: 5px 10px;
        border-radius: 999px;
        cursor: pointer;
      }
      .legend button[aria-pressed='true'] {
        border-color: var(--z);
        background: color-mix(in srgb, var(--z) 14%, var(--e360-white));
        color: var(--e360-ink);
      }
      .legend i {
        width: 10px;
        height: 10px;
        border-radius: 3px;
        background: var(--z);
      }
      .help {
        position: absolute;
        right: 14px;
        bottom: 60px;
        z-index: 5;
        font-size: 11.5px;
        color: var(--e360-ink-3);
        background: var(--e360-glass-strong);
        padding: 5px 10px;
        border-radius: 999px;
      }

      /* Side panel */
      .panel {
        display: flex;
        flex-direction: column;
        height: 600px;
        overflow: hidden;
      }
      .search-in {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 12px;
      }
      .search-in:focus-within {
        border-color: var(--e360-violet-500);
        box-shadow: var(--e360-ring);
      }
      .bare {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        font: inherit;
        font-size: 14px;
        color: var(--e360-ink);
        height: 40px;
      }
      .span-all {
        grid-column: 1 / -1;
      }
      .to-name {
        font-size: 14px;
      }
      .sk-map {
        width: 70%;
        height: 60%;
        border-radius: 24px;
      }
      .p-search {
        padding: 14px;
        border-bottom: 1px solid var(--e360-line);
        position: relative;
      }
      .p-body {
        flex: 1;
        overflow: auto;
        padding: 16px;
      }
      .hits {
        list-style: none;
        margin: 8px 0 0;
        padding: 0;
        display: grid;
        gap: 4px;
      }
      .hit {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
        appearance: none;
        border: 0;
        background: transparent;
        text-align: start;
        font: inherit;
        color: var(--e360-ink);
        padding: 8px;
        border-radius: 12px;
        cursor: pointer;
      }
      .hit:hover,
      .hit:focus-visible {
        background: var(--e360-lavender-50);
      }
      .hit small {
        display: block;
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .zicon {
        flex: none;
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        border-radius: 11px;
        background: color-mix(in srgb, var(--z) 16%, var(--e360-white));
        color: var(--z);
      }
      .p-title {
        display: flex;
        gap: 12px;
        align-items: flex-start;
      }
      .p-title h3 {
        font-size: 18px;
        font-weight: 650;
        overflow-wrap: anywhere;
      }
      .p-title p {
        font-size: 13px;
        color: var(--e360-ink-3);
        margin-top: 2px;
      }
      .big-icon {
        flex: none;
        width: 48px;
        height: 48px;
        border-radius: 15px;
        display: grid;
        place-items: center;
        color: var(--e360-white);
        background: linear-gradient(135deg, var(--z), color-mix(in srgb, var(--z) 55%, var(--e360-indigo-900)));
      }
      .kv {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-top: 14px;
      }
      .kv div {
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--e360-surface-2);
        border: 1px solid var(--e360-line);
      }
      .kv span {
        display: block;
        font-size: 11px;
        color: var(--e360-ink-3);
      }
      .kv strong {
        font-size: 13.5px;
      }
      .p-sec {
        margin-top: 16px;
      }
      .p-sec h4 {
        font-size: 11.5px;
        font-weight: 650;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--e360-ink-3);
        margin: 0 0 8px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .fac {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        padding: 5px 10px;
        border-radius: 999px;
        background: var(--e360-lavender-50);
        color: var(--e360-indigo-800);
      }
      .sched {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 6px;
      }
      .sched li {
        display: flex;
        gap: 10px;
        font-size: 12.5px;
        padding: 8px 10px;
        border-radius: 10px;
        background: var(--e360-surface-2);
        border-inline-start: 3px solid var(--e360-violet-500);
      }
      .sched li.mine {
        border-inline-start-color: var(--e360-amber-500);
      }
      .sched time {
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .p-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 16px;
      }
      .steps {
        list-style: none;
        margin: 12px 0 0;
        padding: 0;
        display: grid;
        gap: 6px;
      }
      .stepbtn {
        width: 100%;
        display: grid;
        grid-template-columns: 30px 1fr;
        gap: 10px;
        align-items: start;
        text-align: start;
        appearance: none;
        border: 1px solid var(--e360-line);
        background: var(--e360-surface);
        font: inherit;
        color: var(--e360-ink);
        padding: 10px;
        border-radius: 14px;
        cursor: pointer;
      }
      .stepbtn[aria-current='step'] {
        border-color: var(--e360-violet-500);
        background: var(--e360-lavender-50);
      }
      .stepnum {
        display: grid;
        place-items: center;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: var(--e360-lavender-100);
        color: var(--e360-indigo-700);
        font-weight: 700;
        font-size: 12px;
      }
      .stepbtn[aria-current='step'] .stepnum {
        background: var(--e360-violet-500);
        color: var(--e360-white);
      }
      .stepbtn strong {
        font-size: 13px;
        display: block;
      }
      .stepbtn small {
        font-size: 11.5px;
        color: var(--e360-ink-3);
      }
      .route-sum {
        display: flex;
        gap: 14px;
        align-items: center;
        padding: 12px 14px;
        border-radius: 14px;
        background: linear-gradient(135deg, var(--e360-indigo-900), var(--e360-violet-500));
        color: var(--e360-white);
      }
      .route-sum strong {
        font-size: 22px;
        letter-spacing: -0.02em;
      }
      .route-sum span {
        font-size: 12px;
        opacity: 0.8;
      }
      form {
        display: grid;
        gap: 12px;
        margin-top: 14px;
      }
      .two {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .confirm {
        display: grid;
        justify-items: center;
        text-align: center;
        gap: 8px;
        padding: 20px 0 6px;
      }
      .confirm .ok {
        width: 64px;
        height: 64px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: linear-gradient(135deg, var(--e360-success), var(--e360-teal));
        color: var(--e360-white);
        animation: pop 560ms var(--e360-ease-spring) both;
      }
      @keyframes pop {
        from {
          transform: scale(0.3);
          opacity: 0;
        }
      }
      .dir-list {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: 4px;
      }
      .state {
        display: grid;
        place-items: center;
        gap: 12px;
        height: 600px;
        border-radius: 26px;
        border: 1px solid var(--e360-line);
        background: var(--e360-surface);
        text-align: center;
        padding: 20px;
      }
      .person-card {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .person-card .e-avatar {
        width: 52px;
        height: 52px;
        font-size: 17px;
      }
      @container (max-width: 1040px) {
        .shell {
          grid-template-columns: 1fr;
        }
        .panel {
          height: auto;
          max-height: 640px;
        }
      }
      @container (max-width: 640px) {
        .viewport,
        .state {
          height: 460px;
        }
        .help {
          display: none;
        }
        .ctl.tl {
          right: 14px;
        }
        .ctl.tr {
          top: 64px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .camera,
        .plate,
        .anchor {
          transition: none;
        }
        .plate.enter-up,
        .plate.enter-down,
        .space.flash rect,
        .you .head::after,
        .confirm .ok {
          animation: none;
        }
        .route-line {
          animation: none;
          stroke-dasharray: none;
        }
      }
      @media (forced-colors: active) {
        .space rect,
        .desk rect {
          stroke: CanvasText;
        }
        .route-line {
          stroke: Highlight;
        }
      }
    `
  ];

  constructor() {
    super();
    this.workplace = null;
    this.people = [];
    this.focus = null;
    this.loading = false;
    this.error = '';
    this._building = 'A';
    this._floor = 3;
    this._mode = '3d';
    this._zoom = 1;
    this._pan = {x: 0, y: 0};
    this._rot = -32;
    this._sel = null;
    this._route = null;
    this._step = 0;
    this._filter = null;
    this._showDesks = true;
    this._q = '';
    this._hits = null;
    this._panel = 'directory';
    this._form = null;
    this._formErr = '';
    this._busy = '';
    this._booking = null;
    this._anim = '';
    this._floors = null;
    this._drag = null;
    this._dragMoved = false;
    this._flashId = '';
    this._lastFocusNonce = null;
  }

  willUpdate(changed) {
    if (changed.has('workplace') && this.workplace && !this._floors) {
      this._floors = this.workplace.floors;
    }
    if ((changed.has('focus') || changed.has('workplace')) && this.focus && this._floors && this.focus.nonce !== this._lastFocusNonce) {
      this._lastFocusNonce = this.focus.nonce;
      this._applyFocus(this.focus);
    }
  }

  /* ---------- Data helpers ---------- */

  get _key() {
    return `${this._building}${this._floor}`;
  }

  _floorData(key = this._key) {
    return this._floors?.[key];
  }

  _space(id) {
    const fl = this._floors?.[id.slice(0, 2)];
    return fl?.spaces.find(s => s.id === id);
  }

  _desk(id) {
    const fl = this._floors?.[id.slice(0, 2)];
    return fl?.desks.find(d => d.id === id);
  }

  _zone(type) {
    return this.workplace?.zoneTypes?.[type] || {color: '--e360-slate', icon: 'map-pin'};
  }

  _zVar(type) {
    return `var(${this._zone(type).color})`;
  }

  /* ---------- Navigation state ---------- */

  _goFloor(building, floor, user = false) {
    if (building === this._building && floor === this._floor) return;
    const up = building === this._building ? floor > this._floor : true;
    this._building = building;
    this._floor = floor;
    if (!prefersReducedMotion()) {
      this._anim = up ? 'up' : 'down';
      setTimeout(() => (this._anim = ''), 700);
    }
    if (user && this._route) {
      const idx = this._route.segments.findIndex(s => s.building === building && s.floor === floor);
      if (idx >= 0) this._step = idx;
    }
  }

  _applyFocus(f) {
    if (f.type === 'place') {
      this._selectSpace(f.id, {fly: true});
      const sp = this._space(f.id);
      if (f.book && sp && this._zone(sp.type).bookable) this._startBooking(sp);
    } else if (f.type === 'person') {
      this._selectPerson(f.id);
    } else if (f.type === 'route') {
      this._selectSpace(f.id, {fly: false});
      this._directions({kind: 'space', id: f.id});
    } else if (f.type === 'map-intent') {
      const it = f.intent || {};
      if (it.type === 'amenity' && it.id) {
        this._selectSpace(it.id, {fly: true});
        return;
      }
      if (it.building) this._goFloor(it.building, it.floor || 1);
      this._sel = null;
      this._route = null;
      if (it.type === 'rooms') {
        this._filter = 'bookable';
        this._panel = 'rooms';
      } else if (it.type === 'desks') {
        this._filter = 'workspace';
        this._showDesks = true;
        this._panel = 'desks';
      }
      this._resetView();
    }
  }

  _selectSpace(id, {fly = true} = {}) {
    const s = this._space(id);
    if (!s) return;
    this._goFloor(s.building, s.floor);
    this._sel = {kind: 'space', id};
    this._panel = 'details';
    this._form = null;
    this._booking = null;
    this._formErr = '';
    this._flash(id);
    if (fly) this._flyTo(s.x + s.w / 2, s.y + s.h / 2, 1.45);
  }

  _selectDesk(id) {
    const d = this._desk(id);
    if (!d) return;
    this._goFloor(d.building, d.floor);
    this._sel = {kind: 'desk', id};
    this._panel = 'details';
    this._form = null;
    this._booking = null;
  }

  _selectPerson(id) {
    const p = (this.people || []).find(x => x.id === id);
    if (!p) return;
    this._sel = {kind: 'person', id};
    this._panel = 'details';
    this._route = null;
    if (p.shareLocation && p.location.desk) {
      const d = this._desk(p.location.desk);
      this._goFloor(p.location.building, p.location.floor);
      if (d) this._flyTo(d.x, d.y, 1.6);
    }
  }

  _flash(id) {
    this._flashId = id;
    setTimeout(() => {
      this._flashId = '';
      this.requestUpdate();
    }, 2900);
  }

  _plateSize() {
    const plate = this.renderRoot?.querySelector?.('.plate');
    return plate ? {w: plate.offsetWidth, h: plate.offsetHeight} : {w: 860, h: 516};
  }

  _flyTo(x, y, zoom) {
    const {w, h} = this._plateSize();
    let dx = (x / 1000 - 0.5) * w;
    let dy = (y / 600 - 0.5) * h;
    if (this._mode === '3d') {
      const r = (this._rot * Math.PI) / 180;
      const rx = dx * Math.cos(r) - dy * Math.sin(r);
      const ry = (dx * Math.sin(r) + dy * Math.cos(r)) * Math.cos((TILT * Math.PI) / 180);
      dx = rx;
      dy = ry;
    }
    this._zoom = zoom;
    this._pan = {x: -dx * zoom, y: -dy * zoom};
  }

  _resetView() {
    this._zoom = 1;
    this._pan = {x: 0, y: 0};
    this._rot = -32;
  }

  _zoomBy(f) {
    const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this._zoom * f));
    const k = z / this._zoom;
    this._pan = {x: this._pan.x * k, y: this._pan.y * k};
    this._zoom = z;
  }

  /* ---------- Pointer & keyboard ---------- */

  _onDown(e) {
    this._dragMoved = false;
    if (e.button !== 0 || e.target.closest?.('button, input, select')) return;
    this._drag = {x: e.clientX, y: e.clientY, pan: {...this._pan}, rot: this._rot, rotate: e.shiftKey && this._mode === '3d', active: false};
  }

  _onMove(e) {
    if (!this._drag) return;
    const dx = e.clientX - this._drag.x;
    const dy = e.clientY - this._drag.y;
    if (!this._drag.active) {
      if (Math.abs(dx) + Math.abs(dy) < 6) return;
      this._drag.active = true;
      this._dragMoved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.classList.add('panning');
    }
    const camera = this.renderRoot.querySelector('.camera');
    if (this._drag.rotate) {
      this._drag.nextRot = this._drag.rot + dx * 0.3;
      const plate = this.renderRoot.querySelector('.plate');
      plate.style.transform = this._plateTransform(this._drag.nextRot);
    } else {
      this._drag.next = {x: this._drag.pan.x + dx, y: this._drag.pan.y + dy};
      camera.style.transform = this._cameraTransform(this._drag.next, this._zoom);
    }
  }

  _onUp(e) {
    if (!this._drag) return;
    e.currentTarget.classList.remove('panning');
    if (this._drag.next) this._pan = this._drag.next;
    if (this._drag.nextRot !== undefined) {
      this._rot = this._drag.nextRot;
      this.renderRoot.querySelector('.plate').style.transform = '';
    }
    this.renderRoot.querySelector('.camera').style.transform = '';
    this._drag = null;
  }

  _onWheel(e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    this._zoomBy(e.deltaY < 0 ? 1.08 : 0.92);
  }

  _onKey(e) {
    const step = 40;
    const map = {
      ArrowLeft: () => (this._pan = {...this._pan, x: this._pan.x + step}),
      ArrowRight: () => (this._pan = {...this._pan, x: this._pan.x - step}),
      ArrowUp: () => (this._pan = {...this._pan, y: this._pan.y + step}),
      ArrowDown: () => (this._pan = {...this._pan, y: this._pan.y - step}),
      '+': () => this._zoomBy(1.15),
      '=': () => this._zoomBy(1.15),
      '-': () => this._zoomBy(0.87),
      r: () => (this._rot += 15),
      R: () => (this._rot -= 15),
      '0': () => this._resetView()
    };
    if (map[e.key] && e.target === e.currentTarget) {
      e.preventDefault();
      map[e.key]();
    }
  }

  _cameraTransform(pan, zoom) {
    return `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`;
  }

  _plateTransform(rot) {
    return this._mode === '3d' ? `rotateX(${TILT}deg) rotateZ(${rot}deg)` : 'none';
  }

  /* ---------- Search ---------- */

  _onSearch(e) {
    this._q = e.target.value;
    const r = searchAll(this._q);
    this._hits = this._q.trim().length >= 2 ? r : null;
  }

  _pickHit(kind, id) {
    this._q = '';
    this._hits = null;
    if (kind === 'person') this._selectPerson(id);
    else this._selectSpace(id, {fly: true});
  }

  /* ---------- Directions ---------- */

  _directions(target) {
    const cur = this.workplace.current;
    const from = {kind: 'desk', id: cur.deskId, building: cur.building, floor: cur.floor};
    let to;
    if (target.kind === 'desk') {
      const d = this._desk(target.id);
      to = {kind: 'desk', id: d.id, building: d.building, floor: d.floor};
    } else {
      const s = this._space(target.id);
      to = {kind: 'space', id: s.id, building: s.building, floor: s.floor};
    }
    this._route = planRoute(this._floors, from, to);
    this._route.targetName = target.kind === 'desk' ? target.id : this._space(target.id).name;
    this._step = 0;
    this._panel = 'route';
    const first = this._route.segments[0];
    this._goFloor(first.building, first.floor);
    this._resetView();
  }

  _setStep(i) {
    this._step = i;
    const seg = this._route.segments[i];
    this._goFloor(seg.building, seg.floor);
  }

  _stepText(seg, i) {
    const r = this._route;
    const last = i === r.segments.length - 1;
    const next = r.segments[i + 1];
    const metres = Math.round(seg.units * 0.065);
    switch (seg.instruction) {
      case 'walk':
        return {title: i18n.getMessage('Walk {0} m to {1}', [String(metres), r.targetName]), icon: 'walk'};
      case 'to-elevator':
        return {
          title: next && next.building === seg.building
            ? i18n.getMessage('Walk to the elevators and go to Floor {0}', [String(next.floor)])
            : i18n.getMessage('Take the elevator down to Floor 1'),
          icon: 'elevator'
        };
      case 'from-elevator':
        return {title: i18n.getMessage('Exit the elevator on Floor {0} and continue {1} m to {2}', [String(seg.floor), String(metres), r.targetName]), icon: last ? 'flag' : 'walk'};
      case 'to-courtyard':
        return {title: i18n.getMessage('Leave Building {0} and cross the courtyard (about 2 min)', [seg.building]), icon: 'arrow-exit-right'};
      case 'courtyard-to-elevator':
        return {title: i18n.getMessage('Enter Building {0} and take the elevator to Floor {1}', [seg.building, String(next?.floor || 1)]), icon: 'elevator'};
      case 'from-courtyard':
        return {title: i18n.getMessage('Enter Building {0} and walk {1} m to {2}', [seg.building, String(metres), r.targetName]), icon: 'flag'};
      default:
        return {title: '', icon: 'walk'};
    }
  }

  /* ---------- Booking ---------- */

  _startBooking(space) {
    const next = timeOptions().find(t => !(space.bookings || []).some(b => t >= b.start && t < b.end)) || '09:00';
    this._form = {date: todayIso(), start: next, duration: 60, title: '', attendees: Math.min(4, space.capacity || 4)};
    this._formErr = '';
    this._panel = 'book';
    this.updateComplete.then(() => this.renderRoot.querySelector('#bk-title')?.focus());
  }

  async _submitBooking(e, space) {
    e.preventDefault();
    const f = this._form;
    if (!f.title.trim()) {
      this._formErr = i18n.getMessage('Add a meeting title.');
      this.renderRoot.querySelector('#bk-title')?.focus();
      return;
    }
    if (!f.date || f.date < todayIso()) {
      this._formErr = i18n.getMessage('Choose today or a future date.');
      return;
    }
    const attendees = Number(f.attendees);
    if (!attendees || attendees < 1) {
      this._formErr = i18n.getMessage('Enter the number of attendees.');
      return;
    }
    if (attendees > space.capacity) {
      this._formErr = i18n.getMessage('{0} seats {1} people. Reduce attendees or pick a larger room.', [space.name, String(space.capacity)]);
      return;
    }
    this._busy = 'book';
    this._formErr = '';
    try {
      const end = addMinutes(f.start, Number(f.duration));
      const booking = await bookRoom({spaceId: space.id, date: f.date, start: f.start, end, title: f.title.trim(), attendees});
      if (f.date === todayIso()) {
        space.bookings = [...(space.bookings || []), {start: booking.start, end: booking.end, title: booking.title, mine: true}];
      }
      this._floors = {...this._floors};
      this._booking = booking;
      this._panel = 'booked';
      emit(this, 'e360:booked', {booking});
    } catch (err) {
      this._formErr = err.conflict
        ? i18n.getMessage('That time conflicts with "{0}" ({1}–{2}). Try another slot.', [err.conflict.title, err.conflict.start, err.conflict.end])
        : err.message || i18n.getMessage('Booking failed. Please try again.');
    } finally {
      this._busy = '';
    }
  }

  async _reserveDesk(desk) {
    this._busy = 'desk';
    try {
      await bookDesk({deskId: desk.id, date: todayIso()});
      desk.status = 'reserved';
      desk.mine = true;
      this._floors = {...this._floors};
      emit(this, 'e360:booked', {booking: {spaceName: desk.id, desk: true, date: todayIso()}});
    } catch (_e) {
      emit(this, 'e360:toast', {message: i18n.getMessage("Couldn't reserve that desk. Try again."), tone: 'error'});
    } finally {
      this._busy = '';
    }
  }

  /* ---------- Rendering: plan ---------- */

  _isDim(space) {
    if (!this._filter) return false;
    if (this._filter === 'bookable') return !this._zone(space.type).bookable;
    return space.type !== this._filter;
  }

  _renderPlan(fl) {
    const segs = this._route ? this._route.segments.filter(s => s.building === fl.building && s.floor === fl.floor) : [];
    const selId = this._sel?.kind === 'space' ? this._sel.id : null;
    const selDesk = this._sel?.kind === 'desk' ? this._sel.id : this._sel?.kind === 'person' ? (this.people || []).find(p => p.id === this._sel.id)?.location?.desk : null;
    const me = this.workplace.current.deskId;
    return svg`
      <rect class="slab" x="6" y="6" width="988" height="588" rx="26" />
      <rect class="corridor" x="40" y="275" width="920" height="50" rx="8" />
      ${fl.spaces
        .filter(s => s.type !== 'exit')
        .map(
          s => svg`<g
            class=${classMap({space: true, [s.type]: true, sel: s.id === selId, dim: this._isDim(s), flash: s.id === this._flashId})}
            style=${`--z:${this._zVar(s.type)}`}
            @click=${() => !this._dragMoved && this._selectSpace(s.id, {fly: false})}
          >
            <rect x=${s.x} y=${s.y} width=${s.w} height=${s.h} rx="12" />
            ${s.type === 'elevator' || s.type === 'stairs' || s.type === 'restroom'
              ? nothing
              : svg`<text class="label" x=${s.x + 14} y=${s.y + 26}>${s.name}</text>
                  <text class="label sub" x=${s.x + 14} y=${s.y + 42}>${zoneLabel(s.type)}${s.capacity ? ` · ${s.capacity}` : ''}</text>`}
          </g>`
        )}
      ${fl.spaces
        .filter(s => s.type === 'exit')
        .map(s => svg`<rect class="exit-mark" x=${s.x} y=${s.y} width=${s.w} height=${s.h} rx="4"><title>${s.name}</title></rect>`)}
      ${this._showDesks
        ? fl.desks.map(
            d => svg`<g
              class=${classMap({desk: true, [d.status]: true, sel: d.id === selDesk, me: d.id === me})}
              @click=${e => {
                e.stopPropagation();
                if (!this._dragMoved) this._selectDesk(d.id);
              }}
            >
              <rect x=${d.x - 15} y=${d.y - 9} width="30" height="16" rx="4" />
              <circle cx=${d.x} cy=${d.y + 13} r="5.5" />
            </g>`
          )
        : nothing}
      ${segs.map(seg => {
        const pts = seg.points.map(p => `${p.x},${p.y}`).join(' ');
        return svg`<polyline class="route-glow" points=${pts} /><polyline class="route-line" points=${pts} />`;
      })}
    `;
  }

  _renderWalls(fl) {
    const selId = this._sel?.kind === 'space' ? this._sel.id : null;
    return fl.spaces
      .filter(s => s.type !== 'exit')
      .map(
        s => html`<div
          class=${classMap({room3d: true, sel: s.id === selId, dim: this._isDim(s)})}
          style=${styleMap({left: pct(s.x, 1000), top: pct(s.y, 600), width: pct(s.w, 1000), height: pct(s.h, 600), '--z': this._zVar(s.type)})}
        >
          <i class="wall h t"></i><i class="wall h b"></i><i class="wall v l"></i><i class="wall v r"></i>
        </div>`
      );
  }

  _billboard() {
    return this._mode === '3d' ? `translateZ(${WALL + 6}px) rotateZ(${-this._rot}deg) rotateX(${-TILT}deg)` : 'none';
  }

  _renderPins(fl) {
    const selId = this._sel?.kind === 'space' ? this._sel.id : null;
    const bb = this._billboard();
    const pins = fl.spaces.filter(s => PIN_TYPES.includes(s.type));
    const cur = this.workplace.current;
    const meDesk = cur.building === fl.building && cur.floor === fl.floor ? this._desk(cur.deskId) : null;
    const person = this._sel?.kind === 'person' ? (this.people || []).find(p => p.id === this._sel.id) : null;
    const personDesk = person && person.shareLocation && person.location.building === fl.building && person.location.floor === fl.floor ? this._desk(person.location.desk) : null;
    const routeEnd = this._route && this._route.to.building === fl.building && this._route.to.floor === fl.floor ? this._route.segments[this._route.segments.length - 1].points.at(-1) : null;
    return html`
      ${pins.map(s => {
        const z = this._zone(s.type);
        const cx = s.x + s.w / 2;
        const cy = s.type === 'elevator' || s.type === 'restroom' ? s.y + s.h / 2 : s.y + s.h * 0.62;
        const av = this._zone(s.type).bookable ? s.availability : null;
        return html`<div class="anchor" style=${styleMap({left: pct(cx, 1000), top: pct(cy, 600), transform: bb})}>
          <button
            class=${classMap({pin: true, sel: s.id === selId, dim: this._isDim(s)})}
            style=${`--z:var(${z.color})`}
            aria-label=${av
              ? i18n.getMessage('{0}, {1}, {2}', [s.name, zoneLabel(s.type), availabilityMeta(av).label])
              : i18n.getMessage('{0}, {1}', [s.name, zoneLabel(s.type)])}
            aria-pressed=${s.id === selId ? 'true' : 'false'}
            @click=${() => this._selectSpace(s.id, {fly: false})}
          >
            <span class="head">
              ${icon({name: `${z.icon}-outline`, size: 'sm'})}
              ${av ? html`<span class="avail ${av}"></span>` : nothing}
            </span>
            <span class="stem"></span>
          </button>
        </div>`;
      })}
      ${meDesk
        ? html`<div class="anchor" style=${styleMap({left: pct(meDesk.x, 1000), top: pct(meDesk.y, 600), transform: bb})}>
            <div class="pin you" style="--z:var(--e360-violet-500)">
              <span class="tag">${i18n.getMessage('You are here')}</span>
              <span class="head">${icon({name: 'user-outline', size: 'sm'})}</span>
              <span class="stem"></span>
            </div>
          </div>`
        : nothing}
      ${personDesk
        ? html`<div class="anchor" style=${styleMap({left: pct(personDesk.x, 1000), top: pct(personDesk.y, 600), transform: bb})}>
            <div class="pin dest" style="--z:var(--e360-amber-500)">
              <span class="tag">${person.name}</span>
              <span class="head">${icon({name: 'user-outline', size: 'sm'})}</span>
              <span class="stem"></span>
            </div>
          </div>`
        : nothing}
      ${routeEnd && this._route.to.kind === 'space'
        ? html`<div class="anchor" style=${styleMap({left: pct(routeEnd.x, 1000), top: pct(routeEnd.y, 600), transform: bb})}>
            <div class="pin dest" style="--z:var(--e360-amber-500)">
              <span class="tag">${this._route.targetName}</span>
              <span class="head">${icon({name: 'flag-outline', size: 'sm'})}</span>
              <span class="stem"></span>
            </div>
          </div>`
        : nothing}
    `;
  }

  /* ---------- Rendering: panel ---------- */

  _renderSearch() {
    const h = this._hits;
    return html`
      <div class="p-search">
        <label class="sr-only" for="map-q">${i18n.getMessage('Search people and places on the map')}</label>
        <div class="search-in e-input">
          ${icon({name: 'magnifying-glass-outline', size: 'sm'})}
          <input
            id="map-q"
            type="search"
            class="bare"
            placeholder=${i18n.getMessage('Find a room, colleague or amenity')}
            .value=${this._q}
            @input=${this._onSearch}
            @keydown=${e => {
              if (e.key === 'Enter' && h) {
                const first = h.places[0] ? ['place', h.places[0].id] : h.people[0] ? ['person', h.people[0].id] : null;
                if (first) this._pickHit(...first);
              }
            }}
          />
        </div>
        ${h
          ? html`<ul class="hits" aria-label=${i18n.getMessage('Map search results')}>
              ${h.people.map(
                p => html`<li><button class="hit" @click=${() => this._pickHit('person', p.id)}>
                  <span class="e-avatar" style=${`--av-a:var(${p.tone[0]});--av-b:var(${p.tone[1]})`}>${p.initials}</span>
                  <span>${p.name}<small>${p.title}</small></span>
                </button></li>`
              )}
              ${h.places.map(
                s => html`<li><button class="hit" @click=${() => this._pickHit('place', s.id)}>
                  <span class="zicon" style=${`--z:${this._zVar(s.type)}`}>${icon({name: `${this._zone(s.type).icon}-outline`, size: 'sm'})}</span>
                  <span>${s.name}<small>${i18n.getMessage('{0} · Building {1}, Floor {2}', [zoneLabel(s.type), s.building, String(s.floor)])}</small></span>
                </button></li>`
              )}
              ${!h.people.length && !h.places.length ? html`<li class="e-hint">${i18n.getMessage('No people or places match.')}</li>` : nothing}
            </ul>`
          : nothing}
      </div>
    `;
  }

  _renderDirectory(fl) {
    const named = fl.spaces.filter(s => !['exit', 'stairs', 'workspace'].includes(s.type));
    const free = fl.desks.filter(d => d.status === 'free').length;
    return html`
      <p class="e-eyebrow">${i18n.getMessage('Building {0} · Floor {1}', [fl.building, String(fl.floor)])}</p>
      <div class="kv">
        <div><span>${i18n.getMessage('Free desks')}</span><strong>${free} / ${fl.desks.length}</strong></div>
        <div><span>${i18n.getMessage('Rooms free now')}</span><strong>${fl.spaces.filter(s => s.availability === 'available').length}</strong></div>
      </div>
      <div class="p-sec">
        <h4>${i18n.getMessage('On this floor')}</h4>
        <ul class="dir-list">
          ${named.map(s => {
            const av = availabilityMeta(s.availability);
            return html`<li><button class="hit" @click=${() => this._selectSpace(s.id, {fly: true})}>
              <span class="zicon" style=${`--z:${this._zVar(s.type)}`}>${icon({name: `${this._zone(s.type).icon}-outline`, size: 'sm'})}</span>
              <span class="e-text-break">${s.name}<small>${zoneLabel(s.type)}${s.capacity ? ` · ${i18n.getMessage('{0} seats', [String(s.capacity)])}` : ''}</small></span>
              ${av ? html`<span class="e-badge tone-${av.tone}">${av.label}</span>` : nothing}
            </button></li>`;
          })}
        </ul>
      </div>
    `;
  }

  _renderRoomsList() {
    const rooms = Object.values(this._floors)
      .flatMap(f => f.spaces)
      .filter(s => this._zone(s.type).bookable)
      .sort((a, b) => (a.availability === 'available' ? -1 : 1) - (b.availability === 'available' ? -1 : 1));
    return html`
      <div class="p-title">
        <div>
          <h3>${i18n.getMessage('Meeting rooms')}</h3>
          <p>${i18n.getMessage('{0} rooms free right now across campus', [String(rooms.filter(r => r.availability === 'available').length)])}</p>
        </div>
      </div>
      <ul class="dir-list p-sec">
        ${rooms.map(s => {
          const av = availabilityMeta(s.availability);
          return html`<li><button class="hit" @click=${() => this._selectSpace(s.id, {fly: true})}>
            <span class="zicon" style=${`--z:${this._zVar(s.type)}`}>${icon({name: `${this._zone(s.type).icon}-outline`, size: 'sm'})}</span>
            <span class="e-text-break">${s.name}<small>${i18n.getMessage('{0} seats · Building {1}, Floor {2}', [String(s.capacity), s.building, String(s.floor)])}</small></span>
            ${av ? html`<span class="e-badge tone-${av.tone}">${av.label}</span>` : nothing}
          </button></li>`;
        })}
      </ul>
    `;
  }

  _renderDesksList(fl) {
    const free = fl.desks.filter(d => d.status === 'free');
    return html`
      <div class="p-title"><div>
        <h3>${i18n.getMessage('Free desks')}</h3>
        <p>${i18n.getMessage('{0} free on Building {1}, Floor {2}', [String(free.length), fl.building, String(fl.floor)])}</p>
      </div></div>
      <ul class="dir-list p-sec">
        ${free.map(
          d => html`<li><button class="hit" @click=${() => this._selectDesk(d.id)}>
            <span class="zicon" style="--z:var(--e360-success)">${icon({name: 'desk-outline', size: 'sm'})}</span>
            <span>${d.id}<small>${this._space(d.spaceId)?.name}</small></span>
          </button></li>`
        )}
      </ul>
    `;
  }

  _renderSpaceDetails(s) {
    const z = this._zone(s.type);
    const av = availabilityMeta(s.availability);
    const nearby = this._floorData(s.id.slice(0, 2))
      .spaces.filter(o => o.id !== s.id && ['cafeteria', 'restroom', 'elevator', 'wellness', 'collab', 'reception'].includes(o.type))
      .sort((a, b) => Math.abs(a.doorPt.x - s.doorPt.x) - Math.abs(b.doorPt.x - s.doorPt.x))
      .slice(0, 3);
    const todays = [...(s.bookings || [])].sort((a, b) => a.start.localeCompare(b.start));
    return html`
      <div class="p-title">
        <span class="big-icon" style=${`--z:var(${z.color})`} aria-hidden="true">${icon({name: `${z.icon}-outline`, size: 'lg'})}</span>
        <div>
          <h3>${z.bookable ? i18n.getMessage('{0} {1}', [zoneLabel(s.type), s.name]) : s.name}</h3>
          <p>${i18n.getMessage('Building {0} · Floor {1}', [s.building, String(s.floor)])}</p>
        </div>
      </div>
      ${av ? html`<p class="p-sec"><span class="e-badge tone-${av.tone}">${av.label}</span> <span class="e-hint">${s.availabilityNote || ''}</span></p>` : nothing}
      <div class="kv">
        <div><span>${i18n.getMessage('Type')}</span><strong>${zoneLabel(s.type)}</strong></div>
        ${s.capacity ? html`<div><span>${i18n.getMessage('Capacity')}</span><strong>${i18n.getMessage('{0} people', [String(s.capacity)])}</strong></div>` : nothing}
        ${s.hours ? html`<div class="span-all"><span>${i18n.getMessage('Hours')}</span><strong>${s.hours}</strong></div>` : nothing}
      </div>
      ${s.detail ? html`<p class="p-sec e-hint">${s.detail}</p>` : nothing}
      ${s.facilities?.length
        ? html`<div class="p-sec"><h4>${i18n.getMessage('Facilities')}</h4><div class="chips">
            ${s.facilities.map(f => html`<span class="fac">${icon({name: 'check-outline', size: 'xs'})} ${f}</span>`)}
          </div></div>`
        : nothing}
      ${z.bookable
        ? html`<div class="p-sec"><h4>${i18n.getMessage("Today's schedule")}</h4>
            ${todays.length
              ? html`<ul class="sched">${todays.map(b => html`<li class=${classMap({mine: !!b.mine})}><time>${b.start}–${b.end}</time><span>${b.title}${b.mine ? html` · <strong>${i18n.getMessage('You')}</strong>` : nothing}</span></li>`)}</ul>`
              : html`<p class="e-hint">${i18n.getMessage('No bookings today.')}</p>`}
          </div>`
        : nothing}
      ${nearby.length
        ? html`<div class="p-sec"><h4>${i18n.getMessage('Nearby')}</h4><div class="chips">
            ${nearby.map(n => html`<button class="e-chip" @click=${() => this._selectSpace(n.id, {fly: true})}>${icon({name: `${this._zone(n.type).icon}-outline`, size: 'xs'})} ${n.name}</button>`)}
          </div></div>`
        : nothing}
      <div class="p-actions">
        ${z.bookable ? html`<button class="e-btn e-btn-primary" @click=${() => this._startBooking(s)}>${icon({name: 'calendar-outline', size: 'sm'})} ${i18n.getMessage('Book this room')}</button>` : nothing}
        <button class=${`e-btn ${z.bookable ? 'e-btn-secondary' : 'e-btn-primary'}`} @click=${() => this._directions({kind: 'space', id: s.id})}>
          ${icon({name: 'map-direction-outline', size: 'sm'})} ${i18n.getMessage('Get directions')}
        </button>
      </div>
    `;
  }

  _renderDeskDetails(d) {
    const ws = this._space(d.spaceId);
    const label = deskStatusLabel(d.status);
    const isMe = d.id === this.workplace.current.deskId;
    return html`
      <div class="p-title">
        <span class="big-icon" style="--z:var(--e360-lavender-300)" aria-hidden="true">${icon({name: 'desk-outline', size: 'lg'})}</span>
        <div><h3>${i18n.getMessage('Desk {0}', [d.id])}</h3><p>${ws?.name} · ${i18n.getMessage('Building {0} · Floor {1}', [d.building, String(d.floor)])}</p></div>
      </div>
      <p class="p-sec">
        <span class="e-badge tone-${d.status === 'free' ? 'success' : d.status === 'reserved' ? 'warning' : 'neutral'}">${isMe ? i18n.getMessage('Your desk') : label}</span>
        ${d.mine ? html`<span class="e-hint"> ${i18n.getMessage('Reserved by you for today')}</span>` : nothing}
      </p>
      <div class="kv">
        <div><span>${i18n.getMessage('Setup')}</span><strong>${i18n.getMessage('Dual monitor')}</strong></div>
        <div><span>${i18n.getMessage('Zone')}</span><strong>${ws?.name}</strong></div>
      </div>
      <div class="p-actions">
        ${d.status === 'free'
          ? html`<button class="e-btn e-btn-primary" ?disabled=${this._busy === 'desk'} @click=${() => this._reserveDesk(d)}>
              ${this._busy === 'desk' ? html`<span class="e-spinner" aria-hidden="true"></span>` : icon({name: 'calendar-check-outline', size: 'sm'})}
              ${i18n.getMessage('Reserve for today')}
            </button>`
          : nothing}
        ${isMe ? nothing : html`<button class="e-btn e-btn-secondary" @click=${() => this._directions({kind: 'desk', id: d.id})}>${icon({name: 'map-direction-outline', size: 'sm'})} ${i18n.getMessage('Get directions')}</button>`}
      </div>
    `;
  }

  _renderPerson(p) {
    return html`
      <div class="person-card">
        <span class="e-avatar" style=${`--av-a:var(${p.tone[0]});--av-b:var(${p.tone[1]})`} aria-hidden="true">${p.initials}</span>
        <div>
          <h3 class="e-text-break">${p.name}</h3>
          <p class="e-hint">${p.title}</p>
        </div>
      </div>
      <div class="kv">
        <div><span>${i18n.getMessage('Department')}</span><strong>${p.department}</strong></div>
        <div><span>${i18n.getMessage('Status')}</span><strong>${p.status}</strong></div>
        <div><span>${i18n.getMessage('Office')}</span><strong>${i18n.getMessage('Building {0}', [p.location.building])}</strong></div>
        <div><span>${i18n.getMessage('Floor & desk')}</span><strong>${p.shareLocation ? i18n.getMessage('Floor {0} · {1}', [String(p.location.floor), p.location.desk]) : i18n.getMessage('Not shared')}</strong></div>
      </div>
      ${p.shareLocation
        ? nothing
        : html`<p class="p-sec e-hint">${icon({name: 'lock-outline', size: 'xs'})} ${i18n.getMessage('{0} has chosen not to share their desk location.', [p.name])}</p>`}
      <div class="p-actions">
        ${p.shareLocation
          ? html`<button class="e-btn e-btn-primary" @click=${() => this._directions({kind: 'desk', id: p.location.desk})}>${icon({name: 'map-direction-outline', size: 'sm'})} ${i18n.getMessage('Directions to desk')}</button>`
          : nothing}
        <button class="e-btn e-btn-secondary" @click=${() => emit(this, 'e360:open', {type: 'person-profile', id: p.id})}>${i18n.getMessage('View profile')}</button>
      </div>
    `;
  }

  _renderRoute() {
    const r = this._route;
    return html`
      <div class="route-sum">
        <div><strong>${i18n.getMessage('{0} min', [String(r.minutes)])}</strong><br /><span>${i18n.getMessage('{0} m walk', [String(r.metres)])}</span></div>
        <div class="e-text-break">
          <span>${i18n.getMessage('From')}</span><br />${i18n.getMessage('Your desk · {0}', [this.workplace.current.deskId])}<br />
          <span>${i18n.getMessage('To')}</span><br /><strong class="to-name">${r.targetName}</strong>
        </div>
      </div>
      <ol class="steps" aria-label=${i18n.getMessage('Route steps')}>
        ${r.segments.map((seg, i) => {
          const t = this._stepText(seg, i);
          return html`<li>
            <button class="stepbtn" aria-current=${i === this._step ? 'step' : 'false'} @click=${() => this._setStep(i)}>
              <span class="stepnum">${i + 1}</span>
              <span>
                <strong>${t.title}</strong>
                <small>${i18n.getMessage('Building {0} · Floor {1}', [seg.building, String(seg.floor)])}${seg.landmarks.length ? ` · ${i18n.getMessage('Passing {0}', [seg.landmarks.join(', ')])}` : ''}</small>
              </span>
            </button>
          </li>`;
        })}
      </ol>
      <div class="p-actions">
        ${this._step < r.segments.length - 1
          ? html`<button class="e-btn e-btn-primary" @click=${() => this._setStep(this._step + 1)}>${i18n.getMessage('Next step')} ${icon({name: 'arrow-right-outline', size: 'sm'})}</button>`
          : nothing}
        <button class="e-btn e-btn-ghost" @click=${() => {
          this._route = null;
          this._panel = this._sel ? 'details' : 'directory';
        }}>${i18n.getMessage('End route')}</button>
      </div>
      <p class="e-hint p-sec" role="status">${i18n.getMessage('Showing step {0} of {1}', [String(this._step + 1), String(r.segments.length)])}</p>
    `;
  }

  _renderBookingForm(s) {
    const f = this._form;
    const set = (k, v) => (this._form = {...this._form, [k]: v});
    return html`
      <button class="e-btn e-btn-ghost e-btn-sm" @click=${() => (this._panel = 'details')}>${icon({name: 'arrow-left-outline', size: 'sm'})} ${s.name}</button>
      <div class="p-title p-sec"><div><h3>${i18n.getMessage('Book {0}', [s.name])}</h3><p>${i18n.getMessage('Up to {0} people', [String(s.capacity)])}</p></div></div>
      <form novalidate aria-label=${i18n.getMessage('Book {0}', [s.name])} @submit=${e => this._submitBooking(e, s)}>
        <div class="e-field">
          <label class="e-label" for="bk-title">${i18n.getMessage('Meeting title')}</label>
          <input id="bk-title" class="e-input" .value=${f.title} @input=${e => set('title', e.target.value)} aria-describedby="bk-err" />
        </div>
        <div class="two">
          <div class="e-field">
            <label class="e-label" for="bk-date">${i18n.getMessage('Date')}</label>
            <input id="bk-date" type="date" class="e-input" .value=${f.date} min=${todayIso()} @input=${e => set('date', e.target.value)} />
          </div>
          <div class="e-field">
            <label class="e-label" for="bk-att">${i18n.getMessage('Attendees')}</label>
            <input id="bk-att" type="number" min="1" max=${s.capacity} class="e-input" .value=${String(f.attendees)} @input=${e => set('attendees', e.target.value)} />
          </div>
        </div>
        <div class="two">
          <div class="e-field">
            <label class="e-label" for="bk-start">${i18n.getMessage('Start')}</label>
            <select id="bk-start" class="e-select" @change=${e => set('start', e.target.value)}>
              ${timeOptions().map(t => html`<option value=${t} ?selected=${t === f.start}>${t}</option>`)}
            </select>
          </div>
          <div class="e-field">
            <label class="e-label" for="bk-dur">${i18n.getMessage('Duration')}</label>
            <select id="bk-dur" class="e-select" @change=${e => set('duration', Number(e.target.value))}>
              ${[30, 60, 90, 120].map(m => html`<option value=${m} ?selected=${m === f.duration}>${i18n.getMessage('{0} min', [String(m)])}</option>`)}
            </select>
          </div>
        </div>
        <span id="bk-err" class="e-error" role="alert">${this._formErr}</span>
        <button class="e-btn e-btn-primary" type="submit" ?disabled=${this._busy === 'book'}>
          ${this._busy === 'book' ? html`<span class="e-spinner" aria-hidden="true"></span> ${i18n.getMessage('Booking…')}` : i18n.getMessage('Confirm booking · {0}–{1}', [f.start, addMinutes(f.start, Number(f.duration))])}
        </button>
        <p class="e-hint">${i18n.getMessage('Demo: reservations are simulated and not written to Workplace Service Delivery.')}</p>
      </form>
    `;
  }

  _renderBooked(s) {
    const b = this._booking;
    return html`
      <div class="confirm" role="status">
        <span class="ok" aria-hidden="true">${icon({name: 'check-outline', size: 'xl'})}</span>
        <h3>${i18n.getMessage("You're booked!")}</h3>
        <p class="e-hint">${i18n.getMessage('{0} · {1} · {2}–{3}', [s.name, b.date, b.start, b.end])}</p>
        <span class="e-badge plain tone-violet">${b.id}</span>
      </div>
      <div class="p-actions">
        <button class="e-btn e-btn-primary" @click=${() => this._directions({kind: 'space', id: s.id})}>${icon({name: 'map-direction-outline', size: 'sm'})} ${i18n.getMessage('Get directions')}</button>
        <button class="e-btn e-btn-ghost" @click=${() => (this._panel = 'details')}>${i18n.getMessage('Done')}</button>
      </div>
    `;
  }

  _renderPanelBody(fl) {
    if (this._panel === 'route' && this._route) return this._renderRoute();
    if (this._panel === 'rooms') return this._renderRoomsList();
    if (this._panel === 'desks') return this._renderDesksList(fl);
    if (this._sel?.kind === 'space') {
      const s = this._space(this._sel.id);
      if (this._panel === 'book' && this._form) return this._renderBookingForm(s);
      if (this._panel === 'booked' && this._booking) return this._renderBooked(s);
      return this._renderSpaceDetails(s);
    }
    if (this._sel?.kind === 'desk') return this._renderDeskDetails(this._desk(this._sel.id));
    if (this._sel?.kind === 'person') {
      const p = (this.people || []).find(x => x.id === this._sel.id);
      if (p) return this._renderPerson(p);
    }
    return this._renderDirectory(fl);
  }

  render() {
    const head = html`
      <div class="sec-head">
        <div>
          <p class="e-eyebrow">${i18n.getMessage('Digital workplace navigator')}</p>
          <h2 class="e-section-title">${i18n.getMessage('Find your way around campus')}</h2>
          <p class="e-section-sub">${i18n.getMessage('Rooms, desks, colleagues and amenities — live on an interactive 3D floor plan.')}</p>
        </div>
      </div>
    `;
    if (this.error) {
      return html`${head}<div class="state" role="alert">
        <div class="e-empty-icon">${icon({name: 'triangle-exclamation-outline', size: 'lg'})}</div>
        <p>${i18n.getMessage("The floor maps couldn't be loaded.")}</p>
        <button class="e-btn e-btn-secondary" @click=${() => emit(this, 'e360:retry', {section: 'workplace'})}>${i18n.getMessage('Retry')}</button>
      </div>`;
    }
    if (this.loading || !this.workplace || !this._floors) {
      return html`${head}<div class="state" role="status" aria-label=${i18n.getMessage('Loading floor maps')}>
        <div class="e-skeleton sk-map"></div>
      </div>`;
    }
    const fl = this._floorData();
    const routeFloors = new Set((this._route?.segments || []).map(s => `${s.building}${s.floor}`));
    const legendTypes = ['meeting', 'conference', 'cafeteria', 'wellness', 'collab', 'quiet', 'workspace'];
    const is3d = this._mode === '3d';
    return html`
      ${head}
      <div class="shell">
        <div
          class="viewport"
          tabindex="0"
          role="region"
          aria-label=${i18n.getMessage('Interactive floor map, Building {0} Floor {1}', [fl.building, String(fl.floor)])}
          aria-describedby="map-help"
          @pointerdown=${this._onDown}
          @pointermove=${this._onMove}
          @pointerup=${this._onUp}
          @pointercancel=${this._onUp}
          @wheel=${this._onWheel}
          @keydown=${this._onKey}
        >
          <span id="map-help" class="sr-only">
            ${i18n.getMessage('Use arrow keys to pan, plus and minus to zoom, R to rotate, 0 to reset. Use the panel to search and select places.')}
          </span>
          <div class="camera" style=${`transform:${this._cameraTransform(this._pan, this._zoom)}`}>
            <div
              class=${classMap({plate: true, flat: !is3d, 'enter-up': this._anim === 'up', 'enter-down': this._anim === 'down'})}
              style=${`transform:${this._plateTransform(this._rot)}`}
            >
              <div class="depth" aria-hidden="true"></div>
              <svg class="plan" viewBox="0 0 1000 600" role="img" aria-label=${i18n.getMessage('Floor plan')}>${this._renderPlan(fl)}</svg>
              ${is3d ? html`<div class="walls" aria-hidden="true">${this._renderWalls(fl)}</div>` : nothing}
              <div class="pins">${this._renderPins(fl)}</div>
            </div>
          </div>

          <div class="ctl tl">
            <div class="seg" role="group" aria-label=${i18n.getMessage('Building')}>
              ${this.workplace.buildings.map(
                b => html`<button aria-pressed=${this._building === b.id ? 'true' : 'false'} @click=${() => this._goFloor(b.id, this._floor, true)}>
                  ${b.name}${routeFloors.size && [...routeFloors].some(k => k[0] === b.id) && b.id !== this._building ? ' •' : ''}
                </button>`
              )}
            </div>
            <div class="seg" role="group" aria-label=${i18n.getMessage('View mode')}>
              <button aria-pressed=${is3d ? 'true' : 'false'} @click=${() => (this._mode = '3d')}>${i18n.getMessage('3D')}</button>
              <button aria-pressed=${!is3d ? 'true' : 'false'} @click=${() => (this._mode = '2d')}>${i18n.getMessage('2D')}</button>
            </div>
            <div class="seg" role="group" aria-label=${i18n.getMessage('Layers')}>
              <button aria-pressed=${this._showDesks ? 'true' : 'false'} @click=${() => (this._showDesks = !this._showDesks)}>${i18n.getMessage('Desks')}</button>
              <button aria-pressed=${this._filter === 'bookable' ? 'true' : 'false'} @click=${() => {
                this._filter = this._filter === 'bookable' ? null : 'bookable';
                this._panel = this._filter ? 'rooms' : 'directory';
              }}>${i18n.getMessage('Bookable rooms')}</button>
            </div>
          </div>

          <div class="ctl tr">
            <button class="e-icon-btn tool" aria-label=${i18n.getMessage('Zoom in')} @click=${() => this._zoomBy(1.2)}>${icon({name: 'plus-outline', size: 'sm'})}</button>
            <button class="e-icon-btn tool" aria-label=${i18n.getMessage('Zoom out')} @click=${() => this._zoomBy(0.83)}>${icon({name: 'minus-outline', size: 'sm'})}</button>
            ${is3d
              ? html`<button class="e-icon-btn tool" aria-label=${i18n.getMessage('Rotate left')} @click=${() => (this._rot -= 20)}>${icon({name: 'rotate-counter-clockwise-outline', size: 'sm'})}</button>
                  <button class="e-icon-btn tool" aria-label=${i18n.getMessage('Rotate right')} @click=${() => (this._rot += 20)}>${icon({name: 'rotate-clockwise-outline', size: 'sm'})}</button>`
              : nothing}
            <button class="e-icon-btn tool" aria-label=${i18n.getMessage('Reset view')} @click=${this._resetView}>${icon({name: 'expand-outline', size: 'sm'})}</button>
          </div>

          <div class="floors" role="group" aria-label=${i18n.getMessage('Floor')}>
            <small>${i18n.getMessage('Floor')}</small>
            ${[3, 2, 1].map(
              f => html`<button
                aria-pressed=${this._floor === f ? 'true' : 'false'}
                aria-label=${i18n.getMessage('Floor {0}', [String(f)])}
                @click=${() => this._goFloor(this._building, f, true)}
              >
                ${f}${routeFloors.has(`${this._building}${f}`) && this._floor !== f ? html`<span class="route-dot" aria-hidden="true"></span>` : nothing}
              </button>`
            )}
          </div>

          <div class="ctl bl">
            <div class="legend" role="group" aria-label=${i18n.getMessage('Highlight by type')}>
              ${legendTypes.map(
                t => html`<button
                  style=${`--z:${this._zVar(t)}`}
                  aria-pressed=${this._filter === t ? 'true' : 'false'}
                  @click=${() => {
                    this._filter = this._filter === t ? null : t;
                    if (t === 'workspace' && this._filter) this._panel = 'desks';
                  }}
                ><i aria-hidden="true"></i>${zoneLabel(t)}</button>`
              )}
            </div>
          </div>
          <span class="help" aria-hidden="true">${is3d ? i18n.getMessage('Drag to pan · Shift+drag to rotate · Ctrl+scroll to zoom') : i18n.getMessage('Drag to pan · Ctrl+scroll to zoom')}</span>
        </div>

        <aside class="e-card panel" aria-label=${i18n.getMessage('Location details')}>
          ${this._renderSearch()}
          <div class="p-body">
            ${this._sel || this._panel !== 'directory'
              ? html`<button class="e-btn e-btn-ghost e-btn-sm" @click=${() => {
                  this._sel = null;
                  this._route = null;
                  this._filter = null;
                  this._panel = 'directory';
                }}>${icon({name: 'arrow-left-outline', size: 'sm'})} ${i18n.getMessage('Floor directory')}</button>`
              : nothing}
            <div class="p-sec">${this._renderPanelBody(fl)}</div>
          </div>
        </aside>
      </div>
    `;
  }
}
