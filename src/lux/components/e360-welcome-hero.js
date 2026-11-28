import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {formatNumber} from '../utils/format.js';

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

/**
 * WelcomeHero — personalised greeting, today's agenda, workplace brief and
 * the concierge entry point over a slow, pausable 3D scene.
 *
 * @fires e360:ask {query}
 * @fires e360:open {type, id}
 */
@customElement('e360-welcome-hero')
export default class E360WelcomeHero extends AIUXElement {
  static properties = {
    employee: {attribute: false},
    agenda: {attribute: false},
    brief: {attribute: false},
    suggestions: {attribute: false},
    greeting: {type: String},
    dateLabel: {type: String},
    _ask: {state: true},
    _visible: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      .hero {
        position: relative;
        overflow: hidden;
        border-radius: 28px;
        padding: clamp(22px, 3.4vw, 40px);
        color: var(--e360-white);
        background: radial-gradient(
            120% 90% at 85% 10%,
            var(--e360-violet-500) 0%,
            transparent 55%
          ),
          radial-gradient(80% 80% at 0% 100%, var(--e360-indigo-700) 0%, transparent 60%),
          linear-gradient(135deg, var(--e360-indigo-950), var(--e360-indigo-800));
        box-shadow: var(--e360-shadow-lg);
        isolation: isolate;
      }
      .texture {
        position: absolute;
        inset: 0;
        z-index: -1;
        background-image: linear-gradient(var(--e360-white-16) 1px, transparent 1px),
          linear-gradient(90deg, var(--e360-white-16) 1px, transparent 1px);
        background-size: 44px 44px;
        mask-image: radial-gradient(70% 70% at 70% 30%, black, transparent 75%);
        opacity: 0.35;
      }

      /* 3D scene */
      .scene {
        position: absolute;
        z-index: -1;
        right: -40px;
        top: -30px;
        width: 520px;
        height: 520px;
        perspective: 900px;
        transform: translate3d(calc(var(--px, 0) * -14px), calc(var(--py, 0) * -10px), 0);
        transition: transform 900ms var(--e360-ease);
        pointer-events: none;
      }
      .cube {
        position: absolute;
        left: 50%;
        top: 46%;
        width: 150px;
        height: 150px;
        margin: -75px;
        transform-style: preserve-3d;
        animation: spin 36s linear infinite;
      }
      .face {
        position: absolute;
        inset: 0;
        border-radius: 22px;
        border: 1px solid var(--e360-white-30);
        background: linear-gradient(135deg, var(--e360-white-16), transparent 70%);
        box-shadow: inset 0 0 40px var(--e360-white-16);
      }
      .f1 { transform: translateZ(75px); }
      .f2 { transform: rotateY(180deg) translateZ(75px); }
      .f3 { transform: rotateY(90deg) translateZ(75px); }
      .f4 { transform: rotateY(-90deg) translateZ(75px); }
      .f5 { transform: rotateX(90deg) translateZ(75px); }
      .f6 { transform: rotateX(-90deg) translateZ(75px); }
      .ring {
        position: absolute;
        left: 50%;
        top: 46%;
        width: 340px;
        height: 340px;
        margin: -170px;
        border-radius: 50%;
        border: 1.5px solid var(--e360-white-30);
        transform: rotateX(72deg) rotateZ(0deg);
        animation: orbit 48s linear infinite;
      }
      .ring::after {
        content: '';
        position: absolute;
        top: -7px;
        left: 50%;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--e360-amber-400);
        box-shadow: 0 0 24px var(--e360-amber-400);
      }
      .orb {
        position: absolute;
        border-radius: 50%;
        filter: blur(0.5px);
        background: radial-gradient(circle at 30% 30%, var(--e360-white-70), transparent 60%),
          linear-gradient(135deg, var(--e360-purple-400), var(--e360-indigo-600));
        opacity: 0.75;
        animation: float 14s var(--e360-ease) infinite alternate;
      }
      .o1 { width: 54px; height: 54px; left: 70px; top: 120px; }
      .o2 {
        width: 28px; height: 28px; left: 380px; top: 360px; animation-delay: -5s;
        background: radial-gradient(circle at 30% 30%, var(--e360-white-70), transparent 60%),
          linear-gradient(135deg, var(--e360-amber-400), var(--e360-orange));
      }
      .o3 { width: 18px; height: 18px; left: 160px; top: 400px; animation-delay: -9s; }
      .paused .cube,
      .paused .ring,
      .paused .orb {
        animation-play-state: paused;
      }
      @keyframes spin {
        from { transform: rotateX(-24deg) rotateY(0deg); }
        to { transform: rotateX(-24deg) rotateY(360deg); }
      }
      @keyframes orbit {
        to { transform: rotateX(72deg) rotateZ(360deg); }
      }
      @keyframes float {
        to { transform: translate3d(0, -26px, 0); }
      }

      .grid {
        display: grid;
        grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
        gap: clamp(20px, 3vw, 40px);
        align-items: end;
      }
      .date {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        color: var(--e360-white-70);
      }
      h1 {
        margin-top: 14px;
        font-size: clamp(28px, 3.6vw, 42px);
        line-height: 1.1;
        font-weight: 700;
        letter-spacing: -0.03em;
      }
      h1 .accent {
        background: linear-gradient(90deg, var(--e360-amber-400), var(--e360-lavender-200));
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
      }
      .sub {
        margin-top: 8px;
        font-size: clamp(15px, 1.5vw, 18px);
        color: var(--e360-white-70);
      }
      .role {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 18px;
      }
      .role span {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 999px;
        background: var(--e360-white-16);
        border: 1px solid var(--e360-white-16);
        font-size: 12.5px;
      }
      form.ask {
        margin-top: 26px;
        display: flex;
        align-items: center;
        gap: 8px;
        max-width: 560px;
        padding: 6px 6px 6px 16px;
        border-radius: 999px;
        background: var(--e360-glass);
        backdrop-filter: blur(16px);
        border: 1px solid var(--e360-white-30);
        box-shadow: var(--e360-shadow-md);
        color: var(--e360-indigo-800);
      }
      form.ask:focus-within {
        box-shadow: 0 0 0 3px var(--e360-white-30), var(--e360-shadow-md);
      }
      form.ask input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        font: inherit;
        font-size: 14.5px;
        color: var(--e360-ink);
      }
      form.ask input::placeholder {
        color: var(--e360-ink-3);
      }
      .sparkle {
        flex: none;
        display: grid;
        place-items: center;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--e360-indigo-600), var(--e360-purple-400));
        color: var(--e360-white);
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
      }
      .chips button {
        appearance: none;
        border: 1px solid var(--e360-white-30);
        background: var(--e360-white-16);
        color: var(--e360-white);
        border-radius: 999px;
        padding: 6px 12px;
        font: inherit;
        font-size: 12.5px;
        cursor: pointer;
        transition: background-color var(--e360-dur) var(--e360-ease);
      }
      .chips button:hover {
        background: var(--e360-white-30);
      }
      .side {
        display: grid;
        gap: 12px;
      }
      .glass {
        border-radius: 20px;
        padding: 16px;
        background: var(--e360-glass-dark);
        border: 1px solid var(--e360-white-16);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
      }
      .glass h2 {
        font-size: 13px;
        font-weight: 600;
        color: var(--e360-white-70);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .agenda {
        list-style: none;
        margin: 10px 0 0;
        padding: 0;
        display: grid;
        gap: 6px;
      }
      .agenda button {
        width: 100%;
        display: grid;
        grid-template-columns: 52px 1fr auto;
        align-items: center;
        gap: 10px;
        text-align: start;
        appearance: none;
        border: 0;
        background: transparent;
        color: var(--e360-white);
        padding: 8px;
        border-radius: 12px;
        cursor: pointer;
        font: inherit;
        transition: background-color var(--e360-dur) var(--e360-ease);
      }
      .agenda button:hover {
        background: var(--e360-white-16);
      }
      .time {
        font-size: 13px;
        font-weight: 650;
        font-variant-numeric: tabular-nums;
      }
      .ag-title {
        font-size: 13.5px;
        font-weight: 600;
      }
      .ag-detail {
        display: block;
        font-size: 12px;
        color: var(--e360-white-70);
      }
      .go {
        color: var(--e360-white-70);
      }
      .brief {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 14px;
        align-items: center;
      }
      .temp {
        font-size: 34px;
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1;
      }
      .temp small {
        display: block;
        font-size: 12px;
        font-weight: 500;
        color: var(--e360-white-70);
        margin-top: 6px;
        letter-spacing: 0;
      }
      .stats {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      .stat strong {
        display: block;
        font-size: 16px;
      }
      .stat span {
        font-size: 11.5px;
        color: var(--e360-white-70);
      }
      .occ {
        grid-column: 1 / -1;
        height: 6px;
        border-radius: 6px;
        background: var(--e360-white-16);
        overflow: hidden;
      }
      .occ i {
        display: block;
        height: 100%;
        width: var(--w);
        border-radius: inherit;
        background: linear-gradient(90deg, var(--e360-amber-400), var(--e360-purple-400));
      }
      .special {
        grid-column: 1 / -1;
        font-size: 12px;
        color: var(--e360-white-70);
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .tag {
        font-size: 10.5px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--e360-white-16);
        color: var(--e360-white-70);
      }
      @container (max-width: 860px) {
        .grid {
          grid-template-columns: 1fr;
        }
        .scene {
          opacity: 0.5;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .cube,
        .ring,
        .orb {
          animation: none;
        }
        .scene {
          transition: none;
          transform: none;
        }
      }
      @media (forced-colors: active) {
        .hero {
          border: 1px solid CanvasText;
        }
        .scene {
          display: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.employee = null;
    this.agenda = [];
    this.brief = null;
    this.suggestions = [];
    this.greeting = '';
    this.dateLabel = '';
    this._ask = '';
    this._visible = true;
    this._io = null;
    this._raf = 0;
  }

  firstUpdated() {
    const hero = this.renderRoot.querySelector('.hero');
    this._io = new IntersectionObserver(entries => {
      this._visible = entries[0].isIntersecting;
    });
    this._io.observe(hero);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._io?.disconnect();
    cancelAnimationFrame(this._raf);
  }

  _onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => {
      const scene = this.renderRoot.querySelector('.scene');
      scene?.style.setProperty('--px', px.toFixed(3));
      scene?.style.setProperty('--py', py.toFixed(3));
    });
  }

  _submit(e) {
    e.preventDefault();
    const q = this._ask.trim();
    emit(this, 'e360:ask', {query: q});
    this._ask = '';
  }

  render() {
    const emp = this.employee;
    const brief = this.brief;
    return html`
      <section class="hero" aria-labelledby="hero-title" @pointermove=${this._onMove}>
        <div class="texture" aria-hidden="true"></div>
        <div class=${classMap({scene: true, paused: !this._visible})} aria-hidden="true">
          <div class="ring"></div>
          <div class="cube">
            <div class="face f1"></div><div class="face f2"></div><div class="face f3"></div>
            <div class="face f4"></div><div class="face f5"></div><div class="face f6"></div>
          </div>
          <div class="orb o1"></div><div class="orb o2"></div><div class="orb o3"></div>
        </div>

        <div class="grid">
          <div>
            <p class="date">${icon({name: 'calendar-outline', size: 'sm'})} ${this.dateLabel}</p>
            <h1 id="hero-title">
              ${this.greeting || i18n.getMessage('Welcome back')}${emp ? html`, <span class="accent">${emp.firstName}!</span>` : nothing}
            </h1>
            <p class="sub">${i18n.getMessage('Your workday, simplified.')}</p>
            ${emp
              ? html`<div class="role">
                  <span>${icon({name: 'briefcase-outline', size: 'sm'})} ${emp.designation}</span>
                  <span>${icon({name: 'user-group-outline', size: 'sm'})} ${emp.department}</span>
                  <span>${icon({name: 'map-pin-outline', size: 'sm'})} ${emp.location.label}</span>
                </div>`
              : nothing}

            <form class="ask" @submit=${this._submit} role="search" aria-label=${i18n.getMessage('Ask Employee 360')}>
              <span class="sparkle" aria-hidden="true">${icon({name: 'ai-sparkle-outline', size: 'sm'})}</span>
              <label class="sr-only" for="hero-ask">${i18n.getMessage('Ask Employee 360 anything')}</label>
              <input
                id="hero-ask"
                type="text"
                autocomplete="off"
                placeholder=${i18n.getMessage('Ask Employee 360 anything…')}
                .value=${this._ask}
                @input=${e => (this._ask = e.target.value)}
              />
              <button class="e-btn e-btn-primary" type="submit">${i18n.getMessage('Ask')}</button>
            </form>
            <div class="chips" role="group" aria-label=${i18n.getMessage('Suggested questions')}>
              ${(this.suggestions || []).slice(0, 3).map(
                s => html`<button type="button" @click=${() => emit(this, 'e360:ask', {query: s})}>${s}</button>`
              )}
            </div>
          </div>

          <div class="side">
            <div class="glass">
              <h2>
                <span>${i18n.getMessage('Today')}</span>
                <span class="tag">${i18n.getMessage('{0} items', [String((this.agenda || []).length)])}</span>
              </h2>
              <ul class="agenda">
                ${(this.agenda || []).map(
                  a => html`<li>
                    <button @click=${() => emit(this, 'e360:open', a.target)}>
                      <span class="time">${a.time}</span>
                      <span>
                        <span class="ag-title">${a.title}</span>
                        <span class="ag-detail">${a.detail}</span>
                      </span>
                      <span class="go" aria-hidden="true">
                        ${icon({name: a.target.type === 'route' ? 'map-direction-outline' : 'chevron-right-outline', size: 'sm'})}
                      </span>
                      <span class="sr-only">${a.target.type === 'route' ? i18n.getMessage('Get directions') : i18n.getMessage('Open')}</span>
                    </button>
                  </li>`
                )}
              </ul>
            </div>

            ${brief
              ? html`<div class="glass">
                  <h2>
                    <span>${brief.site}</span>
                    <span class="tag" title=${i18n.getMessage('Illustrative sample data')}>${i18n.getMessage('Illustrative')}</span>
                  </h2>
                  <div class="brief">
                    <div class="temp">
                      ${formatNumber(brief.temperature)}°
                      <small>${brief.condition}</small>
                    </div>
                    <div class="stats">
                      <div class="stat"><strong>${formatNumber(brief.occupancy)}%</strong><span>${i18n.getMessage('Occupancy')}</span></div>
                      <div class="stat"><strong>${formatNumber(brief.freeDesks)}</strong><span>${i18n.getMessage('Free desks')}</span></div>
                      <div class="stat"><strong>${formatNumber(brief.freeRooms)}</strong><span>${i18n.getMessage('Free rooms')}</span></div>
                    </div>
                    <div
                      class="occ"
                      role="meter"
                      aria-label=${i18n.getMessage('Building occupancy')}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-valuenow=${brief.occupancy}
                      style=${`--w:${brief.occupancy}%`}
                    ><i></i></div>
                    <div class="special">${icon({name: 'food-outline', size: 'sm'})} ${i18n.getMessage("Today's special: {0}", [brief.cafeteriaSpecial])}</div>
                  </div>
                </div>`
              : nothing}
          </div>
        </div>
      </section>
    `;
  }
}
