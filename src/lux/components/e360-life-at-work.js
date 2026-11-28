import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {repeat} from 'lit/directives/repeat.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {dateParts, formatDate, formatNumber, formatRelativeMinutes} from '../utils/format.js';
import {registerForEvent, setCommunityMembership, submitRecognition} from '../services/employee-service.js';

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

/**
 * EngagementSection — "Life at Work": event carousel, announcements,
 * campaigns, communities and the "Celebrate a colleague" recognition widget.
 *
 * @fires e360:open {type, id}
 * @fires e360:event-registered {id, registered}
 * @fires e360:community-changed {id, joined}
 * @fires e360:recognized {recognition}
 * @fires e360:toast {message, tone}
 */
@customElement('e360-life-at-work')
export default class E360LifeAtWork extends AIUXElement {
  static properties = {
    events: {attribute: false},
    announcements: {attribute: false},
    campaigns: {attribute: false},
    communities: {attribute: false},
    people: {attribute: false},
    categories: {attribute: false},
    recognitions: {attribute: false},
    loading: {type: Boolean},
    _busy: {state: true},
    _to: {state: true},
    _cat: {state: true},
    _msg: {state: true},
    _errors: {state: true},
    _sent: {state: true}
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
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .nav {
        display: flex;
        gap: 6px;
      }
      .nav .e-icon-btn {
        border: 1px solid var(--e360-line-strong);
        background: var(--e360-surface);
      }
      .sk-ev {
        height: 300px;
        border-radius: 22px;
      }
      .events {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(280px, calc((100% - 32px) / 3));
        gap: 16px;
        overflow-x: auto;
        scroll-snap-type: x mandatory;
        scroll-behavior: smooth;
        padding: 4px 2px 14px;
        scrollbar-width: none;
        list-style: none;
        margin: 0;
      }
      .events::-webkit-scrollbar {
        display: none;
      }
      .ev {
        scroll-snap-align: start;
        position: relative;
        border-radius: 22px;
        overflow: hidden;
        background: var(--e360-surface);
        border: 1px solid var(--e360-line);
        box-shadow: var(--e360-shadow-sm);
        display: grid;
        grid-template-rows: 150px 1fr;
        transition: transform var(--e360-dur) var(--e360-ease), box-shadow var(--e360-dur) var(--e360-ease);
      }
      .ev:hover {
        transform: translateY(-4px);
        box-shadow: var(--e360-shadow-md);
      }
      .violet { --a: var(--e360-violet-500); --b: var(--e360-indigo-700); }
      .indigo { --a: var(--e360-indigo-600); --b: var(--e360-blue); }
      .teal { --a: var(--e360-teal); --b: var(--e360-emerald); }
      .pink { --a: var(--e360-pink); --b: var(--e360-purple-400); }
      .amber { --a: var(--e360-amber-500); --b: var(--e360-orange); }
      .img {
        position: relative;
        overflow: hidden;
        background: linear-gradient(135deg, var(--a), var(--b));
        color: var(--e360-white);
        isolation: isolate;
      }
      .img::before,
      .img::after {
        content: '';
        position: absolute;
        border-radius: 50%;
        background: var(--e360-white-16);
        z-index: -1;
      }
      .img::before {
        width: 180px;
        height: 180px;
        right: -40px;
        top: -60px;
      }
      .img::after {
        width: 120px;
        height: 120px;
        left: 30%;
        bottom: -70px;
      }
      .img .glyph {
        position: absolute;
        right: 22px;
        bottom: 18px;
        width: 64px;
        height: 64px;
        border-radius: 20px;
        display: grid;
        place-items: center;
        background: var(--e360-white-16);
        border: 1px solid var(--e360-white-30);
        backdrop-filter: blur(6px);
        transition: transform var(--e360-dur-slow) var(--e360-ease-spring);
      }
      .ev:hover .glyph {
        transform: rotate(-8deg) scale(1.08);
      }
      .date {
        position: absolute;
        left: 16px;
        top: 16px;
        display: grid;
        justify-items: center;
        min-width: 52px;
        padding: 6px 10px;
        border-radius: 14px;
        background: var(--e360-white);
        color: var(--e360-ink);
        box-shadow: var(--e360-shadow-md);
      }
      .date strong {
        font-size: 20px;
        line-height: 1;
      }
      .date span {
        font-size: 11px;
        font-weight: 650;
        text-transform: uppercase;
        color: var(--e360-violet-500);
      }
      .cat {
        position: absolute;
        left: 16px;
        bottom: 16px;
        font-size: 11px;
        font-weight: 600;
        padding: 3px 9px;
        border-radius: 999px;
        background: var(--e360-white-16);
        border: 1px solid var(--e360-white-30);
      }
      .ev-body {
        padding: 16px;
        display: grid;
        gap: 8px;
        align-content: start;
      }
      .ev-title {
        appearance: none;
        border: 0;
        background: none;
        padding: 0;
        text-align: start;
        font: inherit;
        font-size: 15.5px;
        font-weight: 650;
        color: var(--e360-ink);
        cursor: pointer;
      }
      .ev-title:hover {
        color: var(--e360-indigo-700);
      }
      .ev-meta {
        display: grid;
        gap: 4px;
        font-size: 12.5px;
        color: var(--e360-ink-3);
      }
      .ev-meta span {
        display: flex;
        gap: 6px;
        align-items: center;
      }
      .ev-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 6px;
      }
      .reg[aria-pressed='true'] {
        background: color-mix(in srgb, var(--e360-success) 12%, var(--e360-white));
        color: var(--e360-success-ink);
        border-color: color-mix(in srgb, var(--e360-success) 30%, transparent);
        box-shadow: none;
      }
      .grid3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
        margin-top: 8px;
      }
      .box {
        padding: 18px;
        display: grid;
        gap: 12px;
        align-content: start;
      }
      .box h3 {
        font-size: 15px;
        font-weight: 650;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ann {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 4px;
      }
      .ann button {
        width: 100%;
        text-align: start;
        appearance: none;
        border: 0;
        background: transparent;
        padding: 10px;
        border-radius: 12px;
        font: inherit;
        color: var(--e360-ink);
        cursor: pointer;
      }
      .ann button:hover {
        background: var(--e360-surface-2);
      }
      .ann strong {
        display: block;
        font-size: 13.5px;
      }
      .ann span {
        display: block;
        font-size: 12.5px;
        color: var(--e360-ink-3);
        margin-top: 2px;
      }
      .ann small {
        display: inline-block;
        font-size: 11px;
        margin-top: 6px;
        color: var(--e360-violet-500);
        font-weight: 600;
      }
      .camp {
        padding: 14px;
        border-radius: 16px;
        background: linear-gradient(135deg, var(--e360-lavender-50), var(--e360-surface));
        border: 1px solid var(--e360-lavender-100);
        display: grid;
        gap: 8px;
      }
      .camp strong {
        font-size: 13.5px;
      }
      .camp p {
        font-size: 12.5px;
        color: var(--e360-ink-3);
      }
      .bar {
        height: 6px;
        border-radius: 6px;
        background: var(--e360-lavender-100);
        overflow: hidden;
      }
      .bar i {
        display: block;
        height: 100%;
        width: var(--w);
        background: linear-gradient(90deg, var(--e360-indigo-600), var(--e360-purple-400));
      }
      .comms {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .rec-form {
        display: grid;
        gap: 12px;
      }
      .cats {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .cats .e-chip {
        justify-content: center;
      }
      .feed {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 8px;
      }
      .feed li {
        font-size: 12.5px;
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--e360-surface-2);
        color: var(--e360-ink-2);
      }
      .feed li.fresh {
        animation: fresh 1.6s var(--e360-ease);
      }
      .feed strong {
        color: var(--e360-ink);
      }
      .success {
        position: relative;
        display: grid;
        justify-items: center;
        text-align: center;
        gap: 8px;
        padding: 16px 0;
      }
      .trophy {
        width: 64px;
        height: 64px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: linear-gradient(135deg, var(--e360-amber-400), var(--e360-orange));
        color: var(--e360-white);
        animation: pop 600ms var(--e360-ease-spring) both;
      }
      .confetti i {
        position: absolute;
        top: 40px;
        left: 50%;
        width: 8px;
        height: 8px;
        border-radius: 2px;
        background: var(--c);
        animation: burst 900ms var(--e360-ease) both;
      }
      @keyframes burst {
        from {
          transform: translate(0, 0) rotate(0);
          opacity: 1;
        }
        to {
          transform: translate(var(--x), var(--y)) rotate(220deg);
          opacity: 0;
        }
      }
      @keyframes pop {
        from {
          transform: scale(0.3);
          opacity: 0;
        }
      }
      @keyframes fresh {
        from {
          background: var(--e360-amber-100);
        }
      }
      @container (max-width: 980px) {
        .grid3 {
          grid-template-columns: 1fr 1fr;
        }
        .events {
          grid-auto-columns: minmax(260px, 46%);
        }
      }
      @container (max-width: 640px) {
        .grid3 {
          grid-template-columns: 1fr;
        }
        .events {
          grid-auto-columns: 86%;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .ev,
        .glyph {
          transition: none;
        }
        .trophy,
        .confetti i,
        .feed li.fresh {
          animation: none;
        }
        .confetti {
          display: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.events = [];
    this.announcements = [];
    this.campaigns = [];
    this.communities = [];
    this.people = [];
    this.categories = [];
    this.recognitions = [];
    this.loading = false;
    this._busy = '';
    this._to = '';
    this._cat = '';
    this._msg = '';
    this._errors = {};
    this._sent = null;
  }

  async _toggleRegister(ev) {
    this._busy = ev.id;
    try {
      const res = await registerForEvent(ev.id, !ev.registered);
      emit(this, 'e360:event-registered', res);
    } catch (_e) {
      emit(this, 'e360:toast', {message: i18n.getMessage('Registration failed. Please try again.'), tone: 'error'});
    } finally {
      this._busy = '';
    }
  }

  async _toggleCommunity(c) {
    this._busy = c.id;
    try {
      const res = await setCommunityMembership(c.id, !c.joined);
      emit(this, 'e360:community-changed', res);
    } catch (_e) {
      emit(this, 'e360:toast', {message: i18n.getMessage("Couldn't update membership."), tone: 'error'});
    } finally {
      this._busy = '';
    }
  }

  _scrollEvents(dir) {
    const t = this.renderRoot.querySelector('.events');
    const card = t?.querySelector('.ev');
    t?.scrollBy({left: dir * ((card?.offsetWidth || 300) + 16), behavior: 'smooth'});
  }

  _onCatKey(e) {
    const ids = (this.categories || []).map(c => c.id);
    const i = ids.indexOf(this._cat);
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = ids[(i + 1 + ids.length) % ids.length];
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = ids[(i - 1 + ids.length) % ids.length];
    if (next) {
      e.preventDefault();
      this._cat = next;
      this.updateComplete.then(() => this.renderRoot.querySelector(`[data-cat="${next}"]`)?.focus());
    }
  }

  async _submit(e) {
    e.preventDefault();
    const errors = {};
    if (!this._to) errors.to = i18n.getMessage('Choose a colleague.');
    if (!this._cat) errors.cat = i18n.getMessage('Choose a category.');
    if (this._msg.trim().length < 10) errors.msg = i18n.getMessage('Write at least 10 characters.');
    this._errors = errors;
    if (Object.keys(errors).length) {
      const first = errors.to ? '#rc-to' : errors.cat ? '[data-cat]' : '#rc-msg';
      this.renderRoot.querySelector(first)?.focus();
      return;
    }
    this._busy = 'recognition';
    try {
      const recognition = await submitRecognition({toId: this._to, category: this._cat, message: this._msg});
      this._sent = recognition;
      emit(this, 'e360:recognized', {recognition});
      this._to = '';
      this._cat = '';
      this._msg = '';
    } catch (err) {
      this._errors = {form: err.message || i18n.getMessage('Something went wrong. Please try again.')};
    } finally {
      this._busy = '';
    }
  }

  _renderEvents() {
    if (this.loading) {
      return html`<div class="events">${[1, 2, 3].map(() => html`<div class="e-skeleton sk-ev"></div>`)}</div>`;
    }
    return html`<ul class="events" aria-label=${i18n.getMessage('Upcoming events')}>
      ${repeat(
        this.events || [],
        ev => ev.id,
        ev => {
          const d = dateParts(ev.date);
          return html`<li class="ev ${ev.tone}">
            <div class="img" aria-hidden="true">
              <div class="date"><strong>${d.day}</strong><span>${d.month}</span></div>
              <span class="cat">${ev.category}</span>
              <span class="glyph">${icon({name: `${ev.icon}-outline`, size: 'xl'})}</span>
            </div>
            <div class="ev-body">
              <button class="ev-title" @click=${() => emit(this, 'e360:open', {type: 'event', id: ev.id})}>${ev.title}</button>
              <div class="ev-meta">
                <span>${icon({name: 'clock-outline', size: 'xs'})} ${formatDate(ev.date, 'long')} · ${ev.time}</span>
                <span>${icon({name: ev.virtual ? 'video-chat-outline' : 'map-pin-outline', size: 'xs'})} ${ev.virtual ? i18n.getMessage('Virtual event') : ev.location}</span>
              </div>
              <div class="ev-foot">
                <span class="e-hint">${ev.seats ? i18n.getMessage('{0} seats', [formatNumber(ev.seats)]) : i18n.getMessage('Open to all')}</span>
                <button
                  class="e-btn e-btn-sm reg ${ev.registered ? 'e-btn-secondary' : 'e-btn-primary'}"
                  aria-pressed=${ev.registered ? 'true' : 'false'}
                  aria-label=${ev.registered ? i18n.getMessage('Registered for {0}. Activate to cancel.', [ev.title]) : i18n.getMessage('Register for {0}', [ev.title])}
                  ?disabled=${this._busy === ev.id}
                  @click=${() => this._toggleRegister(ev)}
                >
                  ${this._busy === ev.id
                    ? html`<span class="e-spinner" aria-hidden="true"></span>`
                    : ev.registered
                      ? html`${icon({name: 'check-outline', size: 'xs'})} ${i18n.getMessage('Registered')}`
                      : i18n.getMessage('Register')}
                </button>
              </div>
            </div>
          </li>`;
        }
      )}
    </ul>`;
  }

  _renderRecognition() {
    const people = (this.people || []).filter(p => p.name !== 'Alex Morgan');
    const confettiColors = ['--e360-amber-400', '--e360-pink', '--e360-violet-500', '--e360-teal', '--e360-blue', '--e360-orange'];
    return html`
      <div class="e-card box">
        <h3>${icon({name: 'star-outline', size: 'sm'})} ${i18n.getMessage('Celebrate a colleague')}</h3>
        ${this._sent
          ? html`<div class="success" role="status">
              <div class="confetti" aria-hidden="true">
                ${confettiColors.map(
                  (c, i) => html`<i style=${`--c:var(${c});--x:${Math.round(Math.cos(i) * 90)}px;--y:${Math.round(Math.sin(i * 1.7) * 60 - 30)}px`}></i>`
                )}
              </div>
              <span class="trophy" aria-hidden="true">${icon({name: 'star-outline', size: 'lg'})}</span>
              <strong>${i18n.getMessage('Recognition sent to {0}!', [this._sent.to])}</strong>
              <span class="e-hint">${i18n.getMessage('It will appear on their profile and the team feed.')}</span>
              <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => (this._sent = null)}>${i18n.getMessage('Recognise someone else')}</button>
            </div>`
          : html`<form class="rec-form" novalidate aria-label=${i18n.getMessage('Celebrate a colleague')} @submit=${this._submit}>
              <div class="e-field">
                <label class="e-label" for="rc-to">${i18n.getMessage('Colleague')}</label>
                <select id="rc-to" class="e-select" aria-invalid=${this._errors.to ? 'true' : 'false'} aria-describedby="rc-to-err" @change=${e => (this._to = e.target.value)}>
                  <option value="" ?selected=${!this._to}>${i18n.getMessage('Select a colleague…')}</option>
                  ${people.map(p => html`<option value=${p.id} ?selected=${this._to === p.id}>${p.name} — ${p.department}</option>`)}
                </select>
                <span id="rc-to-err" class="e-error">${this._errors.to || ''}</span>
              </div>
              <div class="e-field">
                <span class="e-label" id="rc-cat-label">${i18n.getMessage('Category')}</span>
                <div class="cats" role="radiogroup" aria-labelledby="rc-cat-label" aria-describedby="rc-cat-err" @keydown=${this._onCatKey}>
                  ${(this.categories || []).map((c, i) => {
                    const checked = this._cat === c.id;
                    const tabbable = checked || (!this._cat && i === 0);
                    return html`<button
                      type="button"
                      class="e-chip"
                      role="radio"
                      data-cat=${c.id}
                      aria-checked=${checked ? 'true' : 'false'}
                      tabindex=${tabbable ? 0 : -1}
                      @click=${() => (this._cat = c.id)}
                    >${icon({name: `${c.icon}-outline`, size: 'xs'})} ${c.label}</button>`;
                  })}
                </div>
                <span id="rc-cat-err" class="e-error">${this._errors.cat || ''}</span>
              </div>
              <div class="e-field">
                <label class="e-label" for="rc-msg">${i18n.getMessage('Message')}</label>
                <textarea
                  id="rc-msg"
                  class="e-textarea"
                  rows="3"
                  aria-invalid=${this._errors.msg ? 'true' : 'false'}
                  aria-describedby="rc-msg-err"
                  placeholder=${i18n.getMessage('What did they do that made a difference?')}
                  .value=${this._msg}
                  @input=${e => (this._msg = e.target.value)}
                ></textarea>
                <span id="rc-msg-err" class="e-error">${this._errors.msg || ''}</span>
              </div>
              ${this._errors.form ? html`<div class="e-alert" role="alert">${this._errors.form}</div>` : nothing}
              <button class="e-btn e-btn-primary" type="submit" ?disabled=${this._busy === 'recognition'}>
                ${this._busy === 'recognition' ? html`<span class="e-spinner" aria-hidden="true"></span> ${i18n.getMessage('Sending…')}` : i18n.getMessage('Send recognition')}
              </button>
            </form>`}
        <ul class="feed" aria-label=${i18n.getMessage('Recent recognition')}>
          ${(this.recognitions || []).slice(0, 3).map(
            r => html`<li class=${classMap({fresh: r.minutesAgo === 0})}>
              <strong>${r.from}</strong> → <strong>${r.to}</strong>: ${r.message}
              <span class="e-hint"> · ${formatRelativeMinutes(Math.max(1, r.minutesAgo))}</span>
            </li>`
          )}
        </ul>
      </div>
    `;
  }

  render() {
    return html`
      <div class="head">
        <div>
          <p class="e-eyebrow">${i18n.getMessage('Culture & community')}</p>
          <h2 class="e-section-title">${i18n.getMessage('Life at Work')}</h2>
          <p class="e-section-sub">${i18n.getMessage('Events, news and the people who make this place special.')}</p>
        </div>
        <div class="nav">
          <button class="e-icon-btn" aria-label=${i18n.getMessage('Previous events')} @click=${() => this._scrollEvents(-1)}>${icon({name: 'chevron-left-outline', size: 'md'})}</button>
          <button class="e-icon-btn" aria-label=${i18n.getMessage('Next events')} @click=${() => this._scrollEvents(1)}>${icon({name: 'chevron-right-outline', size: 'md'})}</button>
        </div>
      </div>
      ${this._renderEvents()}
      <div class="grid3">
        <div class="e-card box">
          <h3>${icon({name: 'megaphone-outline', size: 'sm'})} ${i18n.getMessage('Announcements')}</h3>
          <ul class="ann">
            ${(this.announcements || []).map(
              a => html`<li><button @click=${() => emit(this, 'e360:open', {type: 'announcement', id: a.id})}>
                <strong>${a.title}</strong><span>${a.summary}</span><small>${a.tag} · ${formatDate(a.date, 'short')}</small>
              </button></li>`
            )}
          </ul>
        </div>
        <div class="e-card box">
          <h3>${icon({name: 'rocketship-outline', size: 'sm'})} ${i18n.getMessage('Campaigns & communities')}</h3>
          ${(this.campaigns || []).map(
            c => html`<div class="camp">
              <strong>${c.title}</strong>
              <p>${c.body}</p>
              ${c.kind === 'learning'
                ? html`<div class="bar" role="meter" aria-label=${c.title} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${c.progress} style=${`--w:${c.progress}%`}><i></i></div>`
                : nothing}
              <div>
                <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => emit(this, 'e360:open', c.kind === 'survey' ? {type: 'survey'} : {type: 'service', id: 'learning-catalog'})}>
                  ${c.cta}
                </button>
              </div>
            </div>`
          )}
          <div class="comms" role="group" aria-label=${i18n.getMessage('Communities')}>
            ${(this.communities || []).map(
              c => html`<button class="e-chip" aria-pressed=${c.joined ? 'true' : 'false'} ?disabled=${this._busy === c.id} @click=${() => this._toggleCommunity(c)}>
                ${c.joined ? icon({name: 'check-outline', size: 'xs'}) : icon({name: 'plus-outline', size: 'xs'})} ${c.name}
                <span class="e-hint">${formatNumber(c.members)}</span>
              </button>`
            )}
          </div>
        </div>
        ${this._renderRecognition()}
      </div>
    `;
  }
}
