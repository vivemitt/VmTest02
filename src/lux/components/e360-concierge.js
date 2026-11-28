import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {repeat} from 'lit/directives/repeat.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {askConcierge, isSimulatedProvider} from '../services/concierge-service.js';
import {availabilityMeta, zoneLabel} from '../utils/labels.js';

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

/**
 * AIConcierge — "Ask Employee 360". Floating launcher, docked panel and
 * full-screen mode, with rich response cards that hand off to services,
 * the workplace map, policies and requests.
 *
 * Responses come from the provider in concierge-service.js. The default
 * provider is SIMULATED and the UI labels it as such.
 *
 * @fires e360:open {type, id}
 */
@customElement('e360-concierge')
export default class E360Concierge extends AIUXElement {
  static properties = {
    suggestions: {attribute: false},
    workItems: {attribute: false},
    people: {attribute: false},
    _open: {state: true},
    _full: {state: true},
    _msgs: {state: true},
    _input: {state: true},
    _thinking: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: contents;
      }
      .fab {
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 70;
        display: flex;
        align-items: center;
        gap: 10px;
        height: 56px;
        padding: 0 20px 0 8px;
        border-radius: 999px;
        border: 0;
        cursor: pointer;
        font: inherit;
        font-size: 14px;
        font-weight: 650;
        color: var(--e360-white);
        background: linear-gradient(135deg, var(--e360-indigo-700), var(--e360-violet-500) 60%, var(--e360-purple-400));
        box-shadow: var(--e360-shadow-glow), var(--e360-shadow-lg);
        transition: transform var(--e360-dur) var(--e360-ease-spring), opacity var(--e360-dur) var(--e360-ease);
        animation: fabIn 700ms var(--e360-ease-spring) 600ms both;
      }
      .fab:hover {
        transform: translateY(-3px) scale(1.02);
      }
      .fab.hidden {
        opacity: 0;
        pointer-events: none;
        transform: scale(0.8);
      }
      .orb {
        position: relative;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: var(--e360-white-16);
      }
      .orb::after {
        content: '';
        position: absolute;
        inset: -3px;
        border-radius: 50%;
        border: 2px solid var(--e360-white-30);
        animation: breathe 3.2s var(--e360-ease) infinite;
      }
      @keyframes breathe {
        50% {
          transform: scale(1.12);
          opacity: 0.3;
        }
      }
      @keyframes fabIn {
        from {
          opacity: 0;
          transform: translateY(20px) scale(0.9);
        }
      }
      .panel {
        position: fixed;
        z-index: 90;
        right: 20px;
        bottom: 20px;
        width: min(420px, calc(100vw - 24px));
        height: min(680px, calc(100vh - 40px));
        display: grid;
        grid-template-rows: auto auto 1fr auto;
        background: var(--e360-surface);
        border-radius: 26px;
        border: 1px solid var(--e360-line);
        box-shadow: var(--e360-shadow-lg);
        overflow: hidden;
        transform-origin: bottom right;
        animation: panelIn var(--e360-dur-slow) var(--e360-ease-spring) both;
      }
      .panel.full {
        inset: 12px;
        width: auto;
        height: auto;
        grid-template-columns: 300px 1fr;
        grid-template-rows: auto auto 1fr auto;
      }
      @keyframes panelIn {
        from {
          opacity: 0;
          transform: scale(0.9) translateY(20px);
        }
      }
      header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 14px 12px 18px;
        color: var(--e360-white);
        background: radial-gradient(120% 140% at 100% 0%, var(--e360-violet-500), transparent 60%),
          linear-gradient(135deg, var(--e360-indigo-950), var(--e360-indigo-800));
      }
      .full header {
        grid-column: 1 / -1;
      }
      header .orb {
        background: linear-gradient(135deg, var(--e360-amber-400), var(--e360-purple-400));
      }
      header h2 {
        font-size: 15.5px;
        font-weight: 650;
      }
      header p {
        font-size: 12px;
        color: var(--e360-white-70);
      }
      header .grow {
        flex: 1;
        min-width: 0;
      }
      header .e-icon-btn {
        color: var(--e360-white-70);
      }
      header .e-icon-btn:hover {
        background: var(--e360-white-16);
        color: var(--e360-white);
      }
      .sim {
        display: flex;
        gap: 8px;
        align-items: center;
        padding: 8px 16px;
        font-size: 11.5px;
        background: var(--e360-amber-100);
        color: var(--e360-warning-ink);
      }
      .full .sim {
        grid-column: 1 / -1;
      }
      .side {
        display: none;
      }
      .full .side {
        display: block;
        grid-row: 3 / 5;
        border-inline-end: 1px solid var(--e360-line);
        padding: 18px;
        overflow: auto;
        background: var(--e360-surface-2);
      }
      .side h3 {
        font-size: 11.5px;
        font-weight: 650;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--e360-ink-3);
        margin: 4px 0 10px;
      }
      .side .stack {
        display: grid;
        gap: 6px;
        margin-bottom: 20px;
      }
      .side button {
        justify-content: flex-start;
        width: 100%;
        white-space: normal;
        text-align: start;
      }
      .log {
        overflow: auto;
        padding: 18px 16px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        scroll-behavior: smooth;
        background: linear-gradient(180deg, var(--e360-lavender-50), var(--e360-surface) 160px);
      }
      .full .log {
        padding: 24px clamp(16px, 6vw, 80px);
      }
      .msg {
        display: flex;
        gap: 10px;
        max-width: 92%;
        animation: msgIn 380ms var(--e360-ease) both;
      }
      .msg.user {
        align-self: flex-end;
        flex-direction: row-reverse;
      }
      @keyframes msgIn {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
      }
      .bubble {
        padding: 10px 14px;
        border-radius: 18px;
        font-size: 14px;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }
      .user .bubble {
        background: linear-gradient(135deg, var(--e360-indigo-600), var(--e360-violet-500));
        color: var(--e360-white);
        border-bottom-right-radius: 6px;
      }
      .bot .bubble {
        background: var(--e360-surface);
        border: 1px solid var(--e360-line);
        border-bottom-left-radius: 6px;
        box-shadow: var(--e360-shadow-xs);
      }
      .avatar {
        flex: none;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: var(--e360-white);
        background: linear-gradient(135deg, var(--e360-indigo-600), var(--e360-purple-400));
      }
      .content {
        display: grid;
        gap: 8px;
        min-width: 0;
      }
      .simtag {
        font-size: 10.5px;
        color: var(--e360-ink-4);
      }
      .rc {
        border-radius: 18px;
        border: 1px solid var(--e360-line);
        background: var(--e360-surface);
        padding: 14px;
        box-shadow: var(--e360-shadow-xs);
        display: grid;
        gap: 10px;
      }
      .rc h4 {
        font-size: 14px;
        font-weight: 650;
        margin: 0;
      }
      .rc p {
        font-size: 12.5px;
        color: var(--e360-ink-3);
      }
      .rc .acts {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .big {
        font-size: 34px;
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1;
        color: var(--e360-indigo-700);
      }
      .big small {
        font-size: 13px;
        font-weight: 500;
        color: var(--e360-ink-3);
        letter-spacing: 0;
      }
      .lb {
        display: grid;
        gap: 6px;
      }
      .lb-row {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 2px 10px;
        font-size: 12.5px;
      }
      .lb-row .bar {
        grid-column: 1 / -1;
        height: 6px;
        border-radius: 6px;
        background: var(--e360-lavender-100);
        overflow: hidden;
      }
      .lb-row .bar i {
        display: block;
        height: 100%;
        width: var(--w);
        background: linear-gradient(90deg, var(--e360-indigo-600), var(--e360-purple-400));
      }
      .loc {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .loc .zi {
        width: 42px;
        height: 42px;
        border-radius: 13px;
        display: grid;
        place-items: center;
        background: var(--e360-lavender-50);
        color: var(--e360-indigo-700);
        flex: none;
      }
      .rc ul {
        margin: 0;
        padding-inline-start: 18px;
        display: grid;
        gap: 4px;
        font-size: 13px;
        color: var(--e360-ink-2);
      }
      .doc {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .li-btn {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        text-align: start;
        appearance: none;
        border: 0;
        background: var(--e360-surface-2);
        padding: 8px 10px;
        border-radius: 10px;
        font: inherit;
        font-size: 13px;
        color: var(--e360-ink);
        cursor: pointer;
      }
      .li-btn:hover {
        background: var(--e360-lavender-50);
      }
      .li-btn small {
        display: block;
        color: var(--e360-ink-3);
        font-size: 11.5px;
      }
      .rc .list {
        display: grid;
        gap: 4px;
        list-style: none;
        padding: 0;
      }
      .sugs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .typing {
        display: inline-flex;
        gap: 4px;
        padding: 14px;
      }
      .typing i {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--e360-violet-500);
        animation: blink 1.2s infinite;
      }
      .typing i:nth-child(2) {
        animation-delay: 0.15s;
      }
      .typing i:nth-child(3) {
        animation-delay: 0.3s;
      }
      @keyframes blink {
        50% {
          opacity: 0.25;
          transform: translateY(-3px);
        }
      }
      form {
        display: flex;
        gap: 8px;
        align-items: center;
        padding: 12px;
        border-top: 1px solid var(--e360-line);
      }
      .full form {
        padding: 14px clamp(16px, 6vw, 80px);
      }
      form input {
        flex: 1;
        min-width: 0;
        height: 46px;
        padding: 0 16px;
        border-radius: 999px;
        border: 1px solid var(--e360-line-strong);
        font: inherit;
        font-size: 14px;
        color: var(--e360-ink);
        background: var(--e360-surface);
      }
      form input:focus {
        outline: none;
        border-color: var(--e360-violet-500);
        box-shadow: var(--e360-ring);
      }
      .send {
        width: 46px;
        height: 46px;
        border-radius: 50%;
        padding: 0;
      }
      .welcome {
        text-align: center;
        display: grid;
        justify-items: center;
        gap: 8px;
        padding: 10px 6px;
      }
      .welcome .orb {
        width: 64px;
        height: 64px;
        background: linear-gradient(135deg, var(--e360-indigo-600), var(--e360-purple-400));
        color: var(--e360-white);
      }
      .welcome h3 {
        font-size: 17px;
      }
      .welcome p {
        font-size: 13px;
        color: var(--e360-ink-3);
      }
      @media (max-width: 760px) {
        .panel.full {
          grid-template-columns: 1fr;
        }
        .full .side {
          display: none;
        }
        .fab .label {
          display: none;
        }
        .fab {
          padding: 0 8px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .fab,
        .panel,
        .msg,
        .orb::after,
        .typing i {
          animation: none;
        }
      }
      @media (forced-colors: active) {
        .panel,
        .rc,
        .bubble {
          border: 1px solid CanvasText;
        }
      }
    `
  ];

  constructor() {
    super();
    this.suggestions = [];
    this.workItems = [];
    this.people = [];
    this._open = false;
    this._full = false;
    this._msgs = [];
    this._input = '';
    this._thinking = false;
    this._n = 0;
    this._onKey = this._onKey.bind(this);
  }

  /** Public API used by the page. */
  openPanel({query = '', fullscreen = false} = {}) {
    this._open = true;
    if (fullscreen) this._full = true;
    document.addEventListener('keydown', this._onKey);
    this.updateComplete.then(() => {
      this.renderRoot.querySelector('#c-input')?.focus();
      if (query) this._send(query);
    });
  }

  close() {
    this._open = false;
    this._full = false;
    document.removeEventListener('keydown', this._onKey);
    this.updateComplete.then(() => this.renderRoot.querySelector('.fab')?.focus());
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('keydown', this._onKey);
  }

  _onKey(e) {
    if (e.key === 'Escape' && this._open) {
      const inDrawer = e.composedPath().some(el => el.tagName === 'E360-DRAWER');
      if (!inDrawer) this.close();
    }
  }

  async _send(text) {
    const q = (text ?? this._input).trim();
    if (!q || this._thinking) return;
    this._input = '';
    this._n += 1;
    this._msgs = [...this._msgs, {id: this._n, role: 'user', text: q}];
    this._thinking = true;
    this._scroll();
    try {
      const res = await askConcierge(q, {workItems: this.workItems || []});
      this._n += 1;
      this._msgs = [...this._msgs, {id: this._n, role: 'bot', ...res}];
    } catch (_e) {
      this._n += 1;
      this._msgs = [
        ...this._msgs,
        {id: this._n, role: 'bot', error: true, text: i18n.getMessage("Sorry — I couldn't reach the assistant service. Please try again."), retry: q, cards: []}
      ];
    } finally {
      this._thinking = false;
      this._scroll();
    }
  }

  _scroll() {
    this.updateComplete.then(() => {
      const log = this.renderRoot.querySelector('.log');
      if (log) log.scrollTop = log.scrollHeight;
    });
  }

  _go(target) {
    emit(this, 'e360:open', target);
    if (!this._full && window.matchMedia('(max-width: 760px)').matches) this.close();
  }

  _renderCard(card) {
    switch (card.kind) {
      case 'leave':
        return html`<div class="rc">
          <div class="big">${card.available} <small>${i18n.getMessage('of {0} days available', [String(card.total)])}</small></div>
          <div class="lb">
            ${card.breakdown.map(
              b => html`<div class="lb-row"><span>${b.type}</span><strong>${b.available}/${b.total}</strong><span class="bar" style=${`--w:${(b.available / b.total) * 100}%`}><i></i></span></div>`
            )}
          </div>
          <div class="acts">
            <button class="e-btn e-btn-primary e-btn-sm" @click=${() => this._go({type: 'service', id: 'apply-leave'})}>${i18n.getMessage('Apply for leave')}</button>
            <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => this._go({type: 'service', id: 'holiday-calendar'})}>${i18n.getMessage('Holiday calendar')}</button>
          </div>
        </div>`;
      case 'service':
        return html`<div class="rc">
          <div class="loc"><span class="zi">${icon({name: 'grid-outline', size: 'md'})}</span><div><h4>${card.title}</h4><p>${card.description}</p></div></div>
          <div class="acts"><button class="e-btn e-btn-primary e-btn-sm" @click=${() => this._go({type: 'service', id: card.serviceId})}>${card.cta}</button></div>
        </div>`;
      case 'location': {
        const av = availabilityMeta(card.availability);
        return html`<div class="rc">
          <div class="loc">
            <span class="zi">${icon({name: 'map-pin-outline', size: 'md'})}</span>
            <div>
              <h4>${card.name}</h4>
              <p>${zoneLabel(card.type)} · ${i18n.getMessage('Building {0}, Floor {1}', [card.building, String(card.floor)])}${card.capacity ? ` · ${i18n.getMessage('{0} seats', [String(card.capacity)])}` : ''}</p>
            </div>
          </div>
          ${av || card.hours
            ? html`<div class="acts">
                ${av ? html`<span class="e-badge tone-${av.tone}">${av.label}</span>` : nothing}
                <span class="e-hint">${card.availabilityNote || card.hours || ''}</span>
              </div>`
            : nothing}
          <div class="acts">
            <button class="e-btn e-btn-primary e-btn-sm" @click=${() => this._go({type: 'route', id: card.spaceId})}>${icon({name: 'map-direction-outline', size: 'sm'})} ${i18n.getMessage('Get directions')}</button>
            <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => this._go({type: 'place', id: card.spaceId})}>${i18n.getMessage('Show on map')}</button>
            ${card.bookable ? html`<button class="e-btn e-btn-ghost e-btn-sm" @click=${() => this._go({type: 'place', id: card.spaceId, book: true})}>${i18n.getMessage('Book')}</button>` : nothing}
          </div>
        </div>`;
      }
      case 'person': {
        const p = (this.people || []).find(x => x.id === card.personId);
        if (!p) return nothing;
        return html`<div class="rc">
          <div class="loc">
            <span class="e-avatar" style=${`--av-a:var(${p.tone[0]});--av-b:var(${p.tone[1]})`} aria-hidden="true">${p.initials}</span>
            <div><h4>${p.name}</h4><p>${p.title} · ${p.department}</p></div>
          </div>
          <p>${p.shareLocation ? i18n.getMessage('Building {0} · Floor {1} · Desk {2}', [p.location.building, String(p.location.floor), p.location.desk]) : i18n.getMessage('Desk location not shared')}</p>
          <div class="acts">
            ${p.shareLocation ? html`<button class="e-btn e-btn-primary e-btn-sm" @click=${() => this._go({type: 'person', id: p.id})}>${i18n.getMessage('Locate on map')}</button>` : nothing}
            <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => this._go({type: 'person-profile', id: p.id})}>${i18n.getMessage('View profile')}</button>
          </div>
        </div>`;
      }
      case 'policy':
        return html`<div class="rc">
          <h4>${card.title}</h4>
          <ul>${card.summary.map(s => html`<li>${s}</li>`)}</ul>
          <div class="doc">${icon({name: 'document-outline', size: 'sm'})} ${i18n.getMessage('{0} · Version {1} · {2}', [card.policyId, card.version, card.effective])}</div>
          <div class="acts">
            <button class="e-btn e-btn-primary e-btn-sm" @click=${() => this._go({type: 'policy', id: card.policyId})}>${i18n.getMessage('Open policy document')}</button>
            <button class="e-btn e-btn-ghost e-btn-sm" @click=${() => this._go({type: 'service', id: 'policy-clarification'})}>${i18n.getMessage('Ask HR')}</button>
          </div>
        </div>`;
      case 'list':
        return html`<div class="rc">
          <h4>${card.title}</h4>
          <ul class="list">
            ${card.items.map(
              it => html`<li>
                ${it.target
                  ? html`<button class="li-btn" @click=${() => this._go(it.target)}><span>${it.label}<small>${it.sub}</small></span>${icon({name: 'chevron-right-outline', size: 'sm'})}</button>`
                  : html`<div class="li-btn"><span>${it.label}<small>${it.sub}</small></span></div>`}
              </li>`
            )}
          </ul>
        </div>`;
      default:
        return nothing;
    }
  }

  _renderMsg(m) {
    if (m.role === 'user') {
      return html`<div class="msg user"><div class="bubble">${m.text}</div></div>`;
    }
    return html`<div class="msg bot">
      <span class="avatar" aria-hidden="true">${icon({name: 'ai-sparkle-outline', size: 'sm'})}</span>
      <div class="content">
        <div class="bubble">${m.text}</div>
        ${(m.cards || []).map(c => this._renderCard(c))}
        ${m.error ? html`<div><button class="e-btn e-btn-secondary e-btn-sm" @click=${() => this._send(m.retry)}>${i18n.getMessage('Try again')}</button></div>` : nothing}
        ${m.suggestions?.length
          ? html`<div class="sugs">${m.suggestions.map(s => html`<button class="e-chip" @click=${() => this._send(s)}>${s}</button>`)}</div>`
          : nothing}
        ${m.simulated ? html`<span class="simtag">${i18n.getMessage('Simulated response · sample data')}</span>` : nothing}
      </div>
    </div>`;
  }

  render() {
    const sims = isSimulatedProvider();
    return html`
      <button
        class=${classMap({fab: true, hidden: this._open})}
        aria-label=${i18n.getMessage('Ask Employee 360')}
        aria-expanded=${this._open ? 'true' : 'false'}
        @click=${() => this.openPanel()}
      >
        <span class="orb" aria-hidden="true">${icon({name: 'ai-sparkle-outline', size: 'md'})}</span>
        <span class="label">${i18n.getMessage('Ask Employee 360')}</span>
      </button>
      ${this._open
        ? html`<section class=${classMap({panel: true, full: this._full})} role="dialog" aria-modal=${this._full ? 'true' : 'false'} aria-labelledby="c-title">
            <header>
              <span class="orb" aria-hidden="true">${icon({name: 'ai-sparkle-outline', size: 'md'})}</span>
              <div class="grow">
                <h2 id="c-title">${i18n.getMessage('Ask Employee 360')}</h2>
                <p>${i18n.getMessage('Your workplace concierge')}</p>
              </div>
              <button class="e-icon-btn" aria-label=${this._full ? i18n.getMessage('Exit full screen') : i18n.getMessage('Open full screen')} @click=${() => (this._full = !this._full)}>
                ${icon({name: this._full ? 'arrows-double-right-outline' : 'expand-outline', size: 'sm'})}
              </button>
              <button class="e-icon-btn" aria-label=${i18n.getMessage('Close assistant')} @click=${() => this.close()}>
                ${icon({name: 'close-outline', size: 'md'})}
              </button>
            </header>
            ${sims
              ? html`<div class="sim">${icon({name: 'circle-info-outline', size: 'sm'})} ${i18n.getMessage('Demo mode: answers are simulated from sample data, not a live AI service.')}</div>`
              : nothing}
            <aside class="side" aria-label=${i18n.getMessage('Shortcuts')}>
              <h3>${i18n.getMessage('Try asking')}</h3>
              <div class="stack">
                ${(this.suggestions || []).map(s => html`<button class="e-btn e-btn-ghost e-btn-sm" @click=${() => this._send(s)}>${icon({name: 'chat-outline', size: 'sm'})} ${s}</button>`)}
              </div>
              <h3>${i18n.getMessage('Quick actions')}</h3>
              <div class="stack">
                <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => this._go({type: 'service', id: 'apply-leave'})}>${icon({name: 'calendar-outline', size: 'sm'})} ${i18n.getMessage('Apply for leave')}</button>
                <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => this._go({type: 'map-intent', intent: {type: 'rooms', building: 'A', floor: 2}})}>${icon({name: 'video-chat-outline', size: 'sm'})} ${i18n.getMessage('Book a room')}</button>
                <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => this._go({type: 'service', id: 'report-issue'})}>${icon({name: 'laptop-outline', size: 'sm'})} ${i18n.getMessage('Report an IT issue')}</button>
                <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => this._go({type: 'service', id: 'payslips'})}>${icon({name: 'receipt-pencil-outline', size: 'sm'})} ${i18n.getMessage('View payslips')}</button>
              </div>
            </aside>
            <div class="log" role="log" aria-live="polite" aria-label=${i18n.getMessage('Conversation')}>
              ${this._msgs.length
                ? nothing
                : html`<div class="welcome">
                    <span class="orb" aria-hidden="true">${icon({name: 'ai-sparkle-outline', size: 'lg'})}</span>
                    <h3>${i18n.getMessage('Hi Alex, how can I help?')}</h3>
                    <p>${i18n.getMessage('Ask about leave, pay, policies, people and places — or start a request.')}</p>
                    <div class="sugs">${(this.suggestions || []).slice(0, 4).map(s => html`<button class="e-chip" @click=${() => this._send(s)}>${s}</button>`)}</div>
                  </div>`}
              ${repeat(this._msgs, m => m.id, m => this._renderMsg(m))}
              ${this._thinking
                ? html`<div class="msg bot"><span class="avatar" aria-hidden="true">${icon({name: 'ai-sparkle-outline', size: 'sm'})}</span><div class="bubble typing" role="status" aria-label=${i18n.getMessage('Assistant is typing')}><i></i><i></i><i></i></div></div>`
                : nothing}
            </div>
            <form
              aria-label=${i18n.getMessage('Send a message')}
              @submit=${e => {
                e.preventDefault();
                this._send();
              }}
            >
              <label for="c-input" class="sr-only">${i18n.getMessage('Message Employee 360')}</label>
              <input
                id="c-input"
                autocomplete="off"
                placeholder=${i18n.getMessage('Ask anything…')}
                .value=${this._input}
                @input=${e => (this._input = e.target.value)}
              />
              <button class="e-btn e-btn-primary send" type="submit" aria-label=${i18n.getMessage('Send')} ?disabled=${!this._input.trim() || this._thinking}>
                ${icon({name: 'send-outline', size: 'sm'})}
              </button>
            </form>
          </section>`
        : nothing}
    `;
  }
}
