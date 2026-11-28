import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {prefersReducedMotion} from '../utils/format.js';

const AUTOPLAY_MS = 6500;
const DRAG_THRESHOLD = 60;

function slides() {
  return [
    {
      id: 'onboarding',
      theme: 'onboard',
      eyebrow: i18n.getMessage('Onboarding journey'),
      title: i18n.getMessage('Welcome Aboard'),
      body: i18n.getMessage('Everything you need for a confident first 90 days — in one guided journey.'),
      actions: [
        {label: i18n.getMessage('Complete your employee checklist'), icon: 'clipboard-check-outline', target: {type: 'onboarding'}},
        {label: i18n.getMessage('Meet your team'), icon: 'user-group-outline', target: {type: 'team'}},
        {label: i18n.getMessage('Set up your profile'), icon: 'user-outline', target: {type: 'profile'}}
      ],
      cta: {label: i18n.getMessage('Start your journey'), target: {type: 'onboarding'}}
    },
    {
      id: 'benefits',
      theme: 'benefits',
      eyebrow: i18n.getMessage('Total rewards'),
      title: i18n.getMessage('Benefits That Matter'),
      body: i18n.getMessage('Health, wealth and wellbeing plans designed around you and your family.'),
      actions: [
        {label: i18n.getMessage('Explore benefits'), icon: 'heart-outline', target: {type: 'service', id: 'benefits-enrollment'}},
        {label: i18n.getMessage('Review available plans'), icon: 'list-outline', target: {type: 'category', id: 'pay'}},
        {label: i18n.getMessage('Access benefits information'), icon: 'document-outline', target: {type: 'ask', query: 'Tell me about my benefits'}}
      ],
      cta: {label: i18n.getMessage('Review my benefits'), target: {type: 'service', id: 'benefits-enrollment'}}
    },
    {
      id: 'career',
      theme: 'career',
      eyebrow: i18n.getMessage('Growth & learning'),
      title: i18n.getMessage('Grow Your Career'),
      body: i18n.getMessage('Personalised learning, clear pathways and programs that move you forward.'),
      actions: [
        {label: i18n.getMessage('Learning opportunities'), icon: 'book-outline', target: {type: 'service', id: 'learning-catalog'}},
        {label: i18n.getMessage('Career pathways'), icon: 'roadmap-outline', target: {type: 'service', id: 'career-development'}},
        {label: i18n.getMessage('Development programs'), icon: 'graduation-cap-outline', target: {type: 'service', id: 'training-registration'}}
      ],
      cta: {label: i18n.getMessage('Explore learning'), target: {type: 'category', id: 'career'}}
    },
    {
      id: 'life',
      theme: 'life',
      eyebrow: i18n.getMessage('Culture & community'),
      title: i18n.getMessage('Life at Work'),
      body: i18n.getMessage('Events, stories and campaigns that bring our people together.'),
      actions: [
        {label: i18n.getMessage('Employee events'), icon: 'calendar-outline', target: {type: 'section', id: 'explore'}},
        {label: i18n.getMessage('Company announcements'), icon: 'megaphone-outline', target: {type: 'section', id: 'explore'}},
        {label: i18n.getMessage('Engagement campaigns'), icon: 'chat-heart-outline', target: {type: 'survey'}}
      ],
      cta: {label: i18n.getMessage("See what's happening"), target: {type: 'section', id: 'explore'}}
    },
    {
      id: 'digital',
      theme: 'digital',
      eyebrow: i18n.getMessage('Spatial workplace'),
      title: i18n.getMessage('Your Digital Workplace'),
      body: i18n.getMessage('Navigate the campus, find amenities and book rooms in an interactive 3D map.'),
      actions: [
        {label: i18n.getMessage('Explore office locations'), icon: 'building-outline', target: {type: 'section', id: 'workplace'}},
        {label: i18n.getMessage('Discover workplace amenities'), icon: 'food-outline', target: {type: 'place', id: 'A1-B4'}},
        {label: i18n.getMessage('Find available meeting rooms'), icon: 'video-chat-outline', target: {type: 'map-intent', intent: {type: 'rooms', building: 'A', floor: 2}}}
      ],
      cta: {label: i18n.getMessage('Open the navigator'), target: {type: 'section', id: 'workplace'}}
    }
  ];
}

/**
 * ExperienceCarousel — "Discover Your Workplace" 3D showcase.
 * Perspective track, drag/swipe, keyboard, pagination, pausable autoplay,
 * pointer parallax and per-card identities.
 *
 * @fires e360:open {type, id}
 */
@customElement('e360-experience-carousel')
export default class E360ExperienceCarousel extends AIUXElement {
  static properties = {
    _index: {state: true},
    _drag: {state: true},
    _dragging: {state: true},
    _playing: {state: true},
    _hovered: {state: true},
    _focused: {state: true},
    _announce: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      .head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 18px;
        flex-wrap: wrap;
      }
      .controls {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .ctl {
        border: 1px solid var(--e360-line-strong);
        background: var(--e360-surface);
      }
      .stage {
        position: relative;
        height: clamp(400px, 42cqw, 460px);
        perspective: 1600px;
        perspective-origin: 50% 40%;
        touch-action: pan-y;
        user-select: none;
        outline: none;
      }
      .stage.dragging {
        cursor: grabbing;
      }
      .slide {
        position: absolute;
        top: 0;
        left: 50%;
        width: min(76%, 940px);
        height: 100%;
        margin-left: calc(min(76%, 940px) / -2);
        transform-style: preserve-3d;
        transition: transform 820ms var(--e360-ease), opacity 820ms var(--e360-ease),
          filter 820ms var(--e360-ease);
        will-change: transform;
        cursor: grab;
      }
      .dragging .slide {
        transition: none;
      }
      .card {
        position: relative;
        height: 100%;
        border-radius: 28px;
        overflow: hidden;
        display: grid;
        grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
        color: var(--e360-white);
        background: linear-gradient(135deg, var(--a), var(--b));
        box-shadow: var(--e360-shadow-lg);
        transition: transform var(--e360-dur-slow) var(--e360-ease),
          box-shadow var(--e360-dur-slow) var(--e360-ease);
        isolation: isolate;
      }
      .slide.active .card:hover {
        transform: translateY(-6px) rotateX(1.5deg);
        box-shadow: 0 44px 80px -28px var(--a);
      }
      .slide:not(.active) .card::after {
        content: '';
        position: absolute;
        inset: 0;
        background: var(--e360-glass-dark);
        opacity: 0.35;
        z-index: 5;
      }
      .onboard { --a: var(--e360-indigo-700); --b: var(--e360-violet-500); --c: var(--e360-amber-400); }
      .benefits { --a: var(--e360-teal); --b: var(--e360-indigo-800); --c: var(--e360-cyan); }
      .career { --a: var(--e360-orange); --b: var(--e360-rose); --c: var(--e360-amber-400); }
      .life { --a: var(--e360-pink); --b: var(--e360-violet-500); --c: var(--e360-amber-400); }
      .digital { --a: var(--e360-blue); --b: var(--e360-indigo-900); --c: var(--e360-cyan); }

      .blob {
        position: absolute;
        border-radius: 50%;
        filter: blur(40px);
        opacity: 0.55;
        z-index: -1;
      }
      .blob.b1 {
        width: 340px;
        height: 340px;
        right: -80px;
        top: -100px;
        background: var(--c);
      }
      .blob.b2 {
        width: 260px;
        height: 260px;
        left: 20%;
        bottom: -160px;
        background: var(--e360-white-30);
      }
      .grain {
        position: absolute;
        inset: 0;
        z-index: -1;
        opacity: 0.18;
        background-image: radial-gradient(var(--e360-white-30) 1px, transparent 1px);
        background-size: 14px 14px;
        mask-image: linear-gradient(90deg, black, transparent 70%);
      }
      .content {
        position: relative;
        padding: clamp(24px, 3.6cqw, 44px);
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
      }
      .pill {
        align-self: flex-start;
        font-size: 11.5px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        padding: 5px 12px;
        border-radius: 999px;
        background: var(--e360-white-16);
        border: 1px solid var(--e360-white-30);
      }
      .title {
        font-size: clamp(26px, 3.4cqw, 38px);
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1.08;
      }
      .body {
        font-size: 15px;
        line-height: 1.5;
        color: var(--e360-white-70);
        max-width: 420px;
      }
      .acts {
        list-style: none;
        margin: 4px 0 0;
        padding: 0;
        display: grid;
        gap: 8px;
      }
      .act {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
        appearance: none;
        border: 1px solid var(--e360-white-16);
        background: var(--e360-white-16);
        backdrop-filter: blur(8px);
        color: var(--e360-white);
        font: inherit;
        font-size: 13.5px;
        font-weight: 550;
        text-align: start;
        padding: 9px 12px;
        border-radius: 14px;
        cursor: pointer;
        transition: background-color var(--e360-dur) var(--e360-ease),
          transform var(--e360-dur) var(--e360-ease);
      }
      .act:hover {
        background: var(--e360-white-30);
        transform: translateX(4px);
      }
      .act .arrow {
        margin-inline-start: auto;
        opacity: 0.7;
      }
      .cta {
        margin-top: auto;
        align-self: flex-start;
        background: var(--e360-white);
        color: var(--e360-indigo-900);
        box-shadow: var(--e360-shadow-md);
      }
      .cta:hover {
        transform: translateY(-1px);
      }

      /* Animated entrance for the active card */
      .slide.active .reveal {
        animation: textIn 700ms var(--e360-ease) both;
      }
      .slide.active .reveal:nth-child(2) { animation-delay: 70ms; }
      .slide.active .reveal:nth-child(3) { animation-delay: 140ms; }
      .slide.active .reveal:nth-child(4) { animation-delay: 210ms; }
      .slide.active .reveal:nth-child(5) { animation-delay: 280ms; }
      @keyframes textIn {
        from {
          opacity: 0;
          transform: translateY(14px);
        }
      }

      /* Art layers */
      .art {
        position: relative;
        min-width: 0;
        transform-style: preserve-3d;
      }
      .layer {
        position: absolute;
        right: var(--r, auto);
        top: var(--t, auto);
        bottom: var(--b, auto);
        rotate: var(--rot, 0deg);
        transform: translate3d(
          calc(var(--mx, 0) * var(--d, 10) * 1px),
          calc(var(--my, 0) * var(--d, 10) * 1px),
          0
        );
        transition: transform 500ms var(--e360-ease);
      }
      .glass {
        background: var(--e360-white-16);
        border: 1px solid var(--e360-white-30);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border-radius: 20px;
        box-shadow: 0 24px 48px -20px var(--e360-glass-dark);
      }
      .solid {
        background: var(--e360-white);
        color: var(--e360-ink);
        border-radius: 18px;
        box-shadow: 0 24px 48px -18px var(--e360-glass-dark);
      }
      .checklist {
        padding: 16px;
        width: 230px;
        display: grid;
        gap: 10px;
      }
      .tagline {
        padding: 10px 14px;
        font-size: 12.5px;
        font-weight: 600;
        display: flex;
        gap: 8px;
        align-items: center;
        white-space: nowrap;
      }
      .iso-wrap {
        perspective: 800px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 12.5px;
        font-weight: 550;
      }
      .tick {
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: var(--e360-success);
        color: var(--e360-white);
        flex: none;
      }
      .ringbig {
        width: 92px;
        height: 92px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: conic-gradient(var(--c) 0 86%, var(--e360-white-16) 0);
        font-weight: 700;
        font-size: 20px;
      }
      .ringbig span {
        display: grid;
        place-items: center;
        width: 72px;
        height: 72px;
        border-radius: 50%;
        background: var(--a);
      }
      .bubble-icon {
        display: grid;
        place-items: center;
        width: 54px;
        height: 54px;
        border-radius: 18px;
        background: var(--e360-white);
        color: var(--a);
        box-shadow: 0 18px 30px -14px var(--e360-glass-dark);
      }
      .avatars {
        display: flex;
      }
      .avatars .e-avatar {
        width: 40px;
        height: 40px;
        border: 3px solid var(--e360-white);
        margin-inline-start: -10px;
      }
      .plan {
        width: 200px;
        padding: 14px 16px;
      }
      .plan small {
        display: block;
        font-size: 11px;
        color: var(--e360-ink-3);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .plan strong {
        display: block;
        font-size: 14px;
        margin-top: 4px;
      }
      .bar {
        height: 6px;
        border-radius: 6px;
        background: var(--e360-lavender-100);
        margin-top: 10px;
        overflow: hidden;
      }
      .bar i {
        display: block;
        height: 100%;
        width: var(--w);
        background: linear-gradient(90deg, var(--a), var(--b));
      }
      .path-svg {
        overflow: visible;
      }
      .path-svg .trail {
        fill: none;
        stroke: var(--e360-white-70);
        stroke-width: 3;
        stroke-dasharray: 2 10;
        stroke-linecap: round;
      }
      .path-svg .node {
        fill: var(--e360-white);
      }
      .path-svg .node.on {
        fill: var(--c);
      }
      .ticket {
        width: 220px;
        padding: 0;
        overflow: hidden;
      }
      .ticket .tt {
        padding: 14px 16px;
        background: linear-gradient(135deg, var(--a), var(--b));
        color: var(--e360-white);
        font-weight: 650;
        font-size: 14px;
      }
      .ticket .tb {
        padding: 12px 16px;
        font-size: 12px;
        color: var(--e360-ink-2);
        display: flex;
        justify-content: space-between;
      }
      .confetti {
        inset: 0;
      }
      .confetti i {
        position: absolute;
        left: var(--x);
        top: var(--y);
        rotate: var(--rot, 0deg);
        width: 10px;
        height: 10px;
        border-radius: 3px;
        background: var(--c);
      }
      .iso {
        width: 260px;
        height: 200px;
        transform: rotateX(56deg) rotateZ(-38deg);
        transform-style: preserve-3d;
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        grid-template-rows: repeat(3, 1fr);
        gap: 8px;
        padding: 12px;
        border-radius: 22px;
        background: var(--e360-white-16);
        border: 1px solid var(--e360-white-30);
      }
      .iso i {
        border-radius: 8px;
        background: var(--e360-white-30);
        box-shadow: 6px 6px 0 var(--e360-glass-dark);
      }
      .iso i.hot {
        background: var(--c);
      }
      .iso i.big {
        grid-column: span 2;
      }
      .pin {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        background: var(--e360-white);
        color: var(--a);
        box-shadow: 0 16px 24px -10px var(--e360-glass-dark);
      }
      .pin span {
        transform: rotate(45deg);
        display: grid;
      }

      .dots {
        display: flex;
        justify-content: center;
        gap: 8px;
        margin-top: 22px;
      }
      .dot {
        appearance: none;
        border: 0;
        padding: 0;
        height: 8px;
        width: 8px;
        border-radius: 999px;
        background: var(--e360-line-strong);
        cursor: pointer;
        transition: width var(--e360-dur) var(--e360-ease), background-color var(--e360-dur) var(--e360-ease);
        position: relative;
      }
      .dot::before {
        content: '';
        position: absolute;
        inset: -10px -4px;
      }
      .dot[aria-current='true'] {
        width: 34px;
        background: linear-gradient(90deg, var(--e360-indigo-600), var(--e360-purple-400));
      }

      @container (max-width: 760px) {
        .slide {
          width: 88%;
          margin-left: -44%;
        }
        .card {
          grid-template-columns: 1fr;
        }
        .art {
          display: none;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .slide {
          transition: opacity 200ms linear;
        }
        .slide.active .reveal {
          animation: none;
        }
        .layer,
        .card,
        .act {
          transition: none;
        }
      }
      @media (forced-colors: active) {
        .card {
          border: 2px solid CanvasText;
        }
        .dot[aria-current='true'] {
          background: Highlight;
        }
      }
    `
  ];

  constructor() {
    super();
    this._index = 0;
    this._drag = 0;
    this._dragging = false;
    this._playing = true;
    this._hovered = false;
    this._focused = false;
    this._announce = '';
    this._timer = null;
    this._visible = true;
    this._start = null;
    this._moved = false;
    this._onVisibility = this._onVisibility.bind(this);
  }

  firstUpdated() {
    if (prefersReducedMotion()) this._playing = false;
    document.addEventListener('visibilitychange', this._onVisibility);
    this._io = new IntersectionObserver(entries => {
      this._visible = entries[0].isIntersecting;
      this._schedule();
    });
    this._io.observe(this.renderRoot.querySelector('.stage'));
    this._schedule();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this._timer);
    this._io?.disconnect();
    document.removeEventListener('visibilitychange', this._onVisibility);
  }

  updated(changed) {
    if (changed.has('_playing') || changed.has('_hovered') || changed.has('_focused')) this._schedule();
  }

  _onVisibility() {
    this._schedule();
  }

  _schedule() {
    clearInterval(this._timer);
    const shouldRun = this._playing && !this._hovered && !this._focused && this._visible && !document.hidden;
    if (shouldRun) {
      this._timer = setInterval(() => this._go(this._index + 1, false), AUTOPLAY_MS);
    }
  }

  _go(i, user = true) {
    const n = slides().length;
    this._index = ((i % n) + n) % n;
    if (user) {
      const s = slides()[this._index];
      this._announce = i18n.getMessage('Slide {0} of {1}: {2}', [String(this._index + 1), String(n), s.title]);
      this._schedule();
    }
  }

  _onKey(e) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      this._go(this._index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this._go(this._index - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      this._go(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      this._go(slides().length - 1);
    }
  }

  _onPointerDown(e) {
    if (e.button !== 0) return;
    this._start = {x: e.clientX, y: e.clientY, width: this.renderRoot.querySelector('.slide')?.offsetWidth || 600};
    this._moved = false;
  }

  _onPointerMove(e) {
    if (this._start) {
      const dx = e.clientX - this._start.x;
      if (!this._dragging && Math.abs(dx) > 8) {
        this._dragging = true;
        this._moved = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
      if (this._dragging) this._drag = dx;
      return;
    }
    // Parallax on the active card
    const active = this.renderRoot.querySelector('.slide.active .card');
    if (!active || prefersReducedMotion()) return;
    const r = active.getBoundingClientRect();
    const mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    const my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    active.style.setProperty('--mx', mx.toFixed(3));
    active.style.setProperty('--my', my.toFixed(3));
  }

  _onPointerUp() {
    if (this._dragging) {
      const dx = this._drag;
      if (dx < -DRAG_THRESHOLD) this._go(this._index + 1);
      else if (dx > DRAG_THRESHOLD) this._go(this._index - 1);
    }
    this._dragging = false;
    this._drag = 0;
    this._start = null;
  }

  _onLeave() {
    this._hovered = false;
    const active = this.renderRoot.querySelector('.slide.active .card');
    active?.style.setProperty('--mx', '0');
    active?.style.setProperty('--my', '0');
    if (this._dragging) this._onPointerUp();
  }

  _onSlideClick(e, i, isActive) {
    if (this._moved) {
      e.preventDefault();
      e.stopPropagation();
      this._moved = false;
      return;
    }
    if (!isActive) {
      e.preventDefault();
      this._go(i);
    }
  }

  _open(target, e) {
    e.stopPropagation();
    if (this._moved) return;
    this.dispatchEvent(new CustomEvent('e360:open', {detail: target, bubbles: true, composed: true}));
  }

  _togglePlay() {
    this._playing = !this._playing;
    this._announce = this._playing ? i18n.getMessage('Slideshow playing') : i18n.getMessage('Slideshow paused');
  }

  _renderArt(s) {
    switch (s.theme) {
      case 'onboard':
        return html`
          <div class="layer glass checklist" style="--d:18; --r:10%; --t:14%">
            ${[i18n.getMessage('Laptop & accounts ready'), i18n.getMessage('Benefits enrolled'), i18n.getMessage('Meet your buddy')].map(
              t => html`<div class="row"><span class="tick">${icon({name: 'check-outline', size: 'xs'})}</span>${t}</div>`
            )}
          </div>
          <div class="layer ringbig" style="--d:28; --r:56%; --t:50%"><span>7/7</span></div>
          <div class="layer avatars" style="--d:12; --r:14%; --b:14%">
            <span class="e-avatar" style="--av-a:var(--e360-pink);--av-b:var(--e360-orange)">SJ</span>
            <span class="e-avatar" style="--av-a:var(--e360-teal);--av-b:var(--e360-cyan)">PR</span>
            <span class="e-avatar" style="--av-a:var(--e360-blue);--av-b:var(--e360-sky)">JL</span>
            <span class="e-avatar" style="--av-a:var(--e360-amber-500);--av-b:var(--e360-orange)">+4</span>
          </div>`;
      case 'benefits':
        return html`
          <div class="layer solid plan" style="--d:10; --r:32%; --t:12%; --rot:-8deg">
            <small>${i18n.getMessage('Vision')}</small><strong>ClearView Basic</strong>
            <div class="bar" style="--w:40%"><i></i></div>
          </div>
          <div class="layer solid plan" style="--d:18; --r:18%; --t:30%; --rot:-2deg">
            <small>${i18n.getMessage('Dental')}</small><strong>Smile Advantage</strong>
            <div class="bar" style="--w:65%"><i></i></div>
          </div>
          <div class="layer solid plan" style="--d:28; --r:6%; --t:50%; --rot:5deg">
            <small>${i18n.getMessage('Medical')}</small><strong>Northwind PPO Plus</strong>
            <div class="bar" style="--w:88%"><i></i></div>
          </div>
          <div class="layer bubble-icon" style="--d:36; --r:62%; --b:12%">${icon({name: 'heart-outline', size: 'lg'})}</div>`;
      case 'career':
        return html`
          <svg class="layer path-svg" style="--d:12; --r:8%; --t:16%" width="300" height="260" viewBox="0 0 300 260" aria-hidden="true">
            <path class="trail" d="M20 230 C 90 220, 80 150, 150 140 S 230 70, 280 30" />
            <circle class="node on" cx="20" cy="230" r="9" />
            <circle class="node on" cx="150" cy="140" r="11" />
            <circle class="node" cx="280" cy="30" r="13" />
          </svg>
          <div class="layer glass tagline" style="--d:24; --r:12%; --t:6%">${i18n.getMessage('Group PM')}</div>
          <div class="layer glass tagline" style="--d:20; --r:42%; --t:44%">${i18n.getMessage('Senior PM · You')}</div>
          <div class="layer bubble-icon" style="--d:34; --r:68%; --b:12%">${icon({name: 'graduation-cap-outline', size: 'lg'})}</div>`;
      case 'life':
        return html`
          <div class="layer confetti" style="--d:30; --r:0; --t:0">
            <i style="--x:18%; --y:18%; --rot:20deg"></i><i style="--x:70%; --y:12%; --rot:-15deg"></i>
            <i style="--x:84%; --y:62%; --rot:40deg"></i><i style="--x:30%; --y:78%; --rot:-30deg"></i>
          </div>
          <div class="layer solid ticket" style="--d:16; --r:16%; --t:16%; --rot:-6deg">
            <div class="tt">${i18n.getMessage('Innovation Week')}</div>
            <div class="tb"><span>${i18n.getMessage('Maker Space')}</span><strong>09:30</strong></div>
          </div>
          <div class="layer glass tagline" style="--d:26; --r:40%; --t:56%">
            ${icon({name: 'megaphone-outline', size: 'sm'})} ${i18n.getMessage('Town Hall this week')}
          </div>
          <div class="layer bubble-icon" style="--d:36; --r:10%; --b:12%">${icon({name: 'chat-heart-outline', size: 'lg'})}</div>`;
      default:
        return html`
          <div class="layer iso-wrap" style="--d:10; --r:10%; --t:18%">
            <div class="iso"><i class="big"></i><i></i><i class="hot"></i><i></i><i></i><i class="big"></i><i></i><i></i><i></i></div>
          </div>
          <div class="layer pin" style="--d:30; --r:40%; --t:22%"><span>${icon({name: 'map-pin-outline', size: 'md'})}</span></div>
          <div class="layer glass tagline" style="--d:22; --r:10%; --b:14%">
            ${icon({name: 'video-chat-outline', size: 'sm'})} ${i18n.getMessage('Orion · Free now')}
          </div>`;
    }
  }

  render() {
    const list = slides();
    const n = list.length;
    const width = this._start?.width || 700;
    return html`
      <div class="head">
        <div>
          <p class="e-eyebrow">${i18n.getMessage('Explore')}</p>
          <h2 class="e-section-title" id="carousel-title">${i18n.getMessage('Discover Your Workplace')}</h2>
          <p class="e-section-sub">${i18n.getMessage('Journeys and experiences curated for you.')}</p>
        </div>
        <div class="controls">
          <button class="e-icon-btn ctl" aria-label=${this._playing ? i18n.getMessage('Pause slideshow') : i18n.getMessage('Play slideshow')} @click=${this._togglePlay}>
            ${icon({name: this._playing ? 'pause-outline' : 'play-outline', size: 'sm'})}
          </button>
          <button class="e-icon-btn ctl" aria-label=${i18n.getMessage('Previous slide')} @click=${() => this._go(this._index - 1)}>
            ${icon({name: 'chevron-left-outline', size: 'md'})}
          </button>
          <button class="e-icon-btn ctl" aria-label=${i18n.getMessage('Next slide')} @click=${() => this._go(this._index + 1)}>
            ${icon({name: 'chevron-right-outline', size: 'md'})}
          </button>
        </div>
      </div>

      <section
        class=${classMap({stage: true, dragging: this._dragging})}
        data-a11y-skip
        aria-roledescription=${i18n.getMessage('carousel')}
        aria-labelledby="carousel-title"
        @keydown=${this._onKey}
        @pointerdown=${this._onPointerDown}
        @pointermove=${this._onPointerMove}
        @pointerup=${this._onPointerUp}
        @pointercancel=${this._onPointerUp}
        @pointerenter=${() => (this._hovered = true)}
        @pointerleave=${this._onLeave}
        @focusin=${() => (this._focused = true)}
        @focusout=${e => {
          if (!e.currentTarget.contains(e.relatedTarget)) this._focused = false;
        }}
      >
        ${list.map((s, i) => {
          let o = i - this._index;
          if (o > n / 2) o -= n;
          if (o < -n / 2) o += n;
          const pos = o + this._drag / width;
          const abs = Math.abs(pos);
          const isActive = o === 0;
          const style = {
            transform: `translateX(${pos * 60}%) translateZ(${-abs * 170}px) rotateY(${-pos * 22}deg) scale(${1 - Math.min(abs, 2) * 0.06})`,
            opacity: abs > 2.1 ? '0' : String(1 - Math.min(abs, 2) * 0.22),
            zIndex: String(20 - Math.round(abs * 4)),
            pointerEvents: abs > 1.6 ? 'none' : 'auto'
          };
          return html`
            <div
              class=${classMap({slide: true, active: isActive})}
              style=${styleMap(style)}
              role="group"
              aria-roledescription=${i18n.getMessage('slide')}
              aria-label=${i18n.getMessage('{0} of {1}: {2}', [String(i + 1), String(n), s.title])}
              aria-hidden=${isActive ? 'false' : 'true'}
              @click=${e => this._onSlideClick(e, i, isActive)}
            >
              <article class="card ${s.theme}">
                <span class="blob b1" aria-hidden="true"></span>
                <span class="blob b2" aria-hidden="true"></span>
                <span class="grain" aria-hidden="true"></span>
                <div class="content">
                  <span class="pill reveal">${s.eyebrow}</span>
                  <h3 class="title reveal">${s.title}</h3>
                  <p class="body reveal">${s.body}</p>
                  <ul class="acts reveal">
                    ${s.actions.map(
                      a => html`<li>
                        <button class="act" tabindex=${isActive ? 0 : -1} @click=${e => this._open(a.target, e)}>
                          ${icon({name: a.icon, size: 'sm'})}
                          <span>${a.label}</span>
                          <span class="arrow" aria-hidden="true">${icon({name: 'arrow-right-outline', size: 'sm'})}</span>
                        </button>
                      </li>`
                    )}
                  </ul>
                  <button class="e-btn cta reveal" tabindex=${isActive ? 0 : -1} @click=${e => this._open(s.cta.target, e)}>
                    ${s.cta.label} ${icon({name: 'arrow-right-outline', size: 'sm'})}
                  </button>
                </div>
                <div class="art" aria-hidden="true">${this._renderArt(s)}</div>
              </article>
            </div>
          `;
        })}
      </section>

      <div class="dots" role="group" aria-label=${i18n.getMessage('Choose slide')}>
        ${list.map(
          (s, i) => html`<button
            class="dot"
            aria-label=${i18n.getMessage('Go to slide {0}: {1}', [String(i + 1), s.title])}
            aria-current=${i === this._index ? 'true' : 'false'}
            @click=${() => this._go(i)}
          ></button>`
        )}
      </div>
      <div class="sr-only" aria-live=${this._playing ? 'off' : 'polite'}>${this._announce || nothing}</div>
    `;
  }
}
