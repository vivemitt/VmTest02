import {html, css, nothing, isServer} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {searchAll} from '../services/search-service.js';
import {formatRelativeMinutes} from '../utils/format.js';
import {zoneLabel} from '../utils/labels.js';

const NAV = [
  {id: 'home', label: () => i18n.getMessage('Home')},
  {id: 'my-work', label: () => i18n.getMessage('My Work')},
  {id: 'services', label: () => i18n.getMessage('Services')},
  {id: 'workplace', label: () => i18n.getMessage('Workplace')},
  {id: 'explore', label: () => i18n.getMessage('Explore')}
];

const NOTIF_ICON = {
  task: 'clipboard-outline',
  approval: 'circle-check-outline',
  request: 'ticket-outline',
  policy: 'document-outline',
  event: 'calendar-outline',
  workplace: 'map-pin-outline'
};

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

/**
 * GlobalHeader — brand, section navigation, intelligent search,
 * notification center, help and profile menu.
 *
 * @fires e360:navigate {section}
 * @fires e360:open {type, id, query}
 * @fires e360:notification-read {id}
 * @fires e360:notifications-read-all
 */
@customElement('e360-global-header')
export default class E360GlobalHeader extends AIUXElement {
  static properties = {
    employee: {attribute: false},
    notifications: {attribute: false},
    workItems: {attribute: false},
    activeSection: {type: String},
    demo: {type: Boolean},
    _query: {state: true},
    _results: {state: true},
    _activeIdx: {state: true},
    _searchOpen: {state: true},
    _panel: {state: true},
    _notifTab: {state: true},
    _bump: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
        position: sticky;
        top: 0;
        z-index: 60;
      }
      .bar {
        display: flex;
        align-items: center;
        gap: 18px;
        height: 64px;
        padding: 0 clamp(14px, 3vw, 32px);
        background: var(--e360-glass-strong);
        backdrop-filter: saturate(160%) blur(18px);
        -webkit-backdrop-filter: saturate(160%) blur(18px);
        border-bottom: 1px solid var(--e360-line);
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: none;
        appearance: none;
        background: none;
        border: 0;
        padding: 4px;
        border-radius: 12px;
        cursor: pointer;
        font: inherit;
        color: var(--e360-ink);
      }
      .logo {
        position: relative;
        width: 32px;
        height: 32px;
        border-radius: 10px;
        background: conic-gradient(
          from 200deg,
          var(--e360-indigo-600),
          var(--e360-purple-400),
          var(--e360-amber-400),
          var(--e360-indigo-600)
        );
        box-shadow: var(--e360-shadow-glow);
      }
      .logo::after {
        content: '';
        position: absolute;
        inset: 7px;
        border-radius: 50%;
        border: 2.5px solid var(--e360-white);
        border-right-color: transparent;
        transform: rotate(-35deg);
      }
      .brand-name {
        font-weight: 700;
        letter-spacing: -0.02em;
        font-size: 16px;
        white-space: nowrap;
      }
      .brand-name span {
        color: var(--e360-violet-500);
      }
      .demo {
        font-size: 10.5px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--e360-amber-100);
        color: var(--e360-warning-ink);
        white-space: nowrap;
      }
      nav ul {
        display: flex;
        gap: 2px;
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .nav-link {
        appearance: none;
        position: relative;
        border: 0;
        background: transparent;
        font: inherit;
        font-size: 13.5px;
        font-weight: 550;
        color: var(--e360-ink-2);
        padding: 8px 12px;
        border-radius: 10px;
        cursor: pointer;
        transition: color var(--e360-dur) var(--e360-ease),
          background-color var(--e360-dur) var(--e360-ease);
      }
      .nav-link:hover {
        color: var(--e360-indigo-700);
        background: var(--e360-lavender-50);
      }
      .nav-link[aria-current='true'] {
        color: var(--e360-indigo-800);
      }
      .nav-link[aria-current='true']::after {
        content: '';
        position: absolute;
        left: 12px;
        right: 12px;
        bottom: 2px;
        height: 2px;
        border-radius: 2px;
        background: linear-gradient(90deg, var(--e360-indigo-600), var(--e360-purple-400));
      }
      .search {
        position: relative;
        flex: 1;
        max-width: 520px;
        margin-inline: auto;
      }
      .search-box {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 42px;
        padding: 0 8px 0 14px;
        border-radius: 999px;
        background: var(--e360-surface);
        border: 1px solid var(--e360-line-strong);
        color: var(--e360-ink-3);
        transition: box-shadow var(--e360-dur) var(--e360-ease),
          border-color var(--e360-dur) var(--e360-ease);
      }
      .search-box:focus-within {
        border-color: var(--e360-violet-500);
        box-shadow: var(--e360-ring);
      }
      .search-box input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        font: inherit;
        font-size: 14px;
        color: var(--e360-ink);
      }
      .search-box input:focus-visible {
        outline: none;
      }
      kbd {
        font: inherit;
        font-size: 11px;
        color: var(--e360-ink-3);
        border: 1px solid var(--e360-line-strong);
        border-radius: 6px;
        padding: 1px 7px;
      }
      .results {
        position: absolute;
        top: calc(100% + 8px);
        left: 0;
        right: 0;
        max-height: min(70vh, 520px);
        overflow: auto;
        padding: 8px;
        background: var(--e360-surface);
        border: 1px solid var(--e360-line);
        border-radius: var(--e360-radius);
        box-shadow: var(--e360-shadow-lg);
        animation: drop var(--e360-dur) var(--e360-ease) both;
      }
      .group-label {
        padding: 10px 10px 4px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--e360-ink-3);
      }
      .opt {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 9px 10px;
        border-radius: 12px;
        cursor: pointer;
        color: var(--e360-ink);
      }
      .opt[aria-selected='true'] {
        background: var(--e360-lavender-50);
      }
      .opt-icon {
        flex: none;
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: var(--e360-lavender-100);
        color: var(--e360-indigo-700);
      }
      .opt-text {
        min-width: 0;
        flex: 1;
      }
      .opt-title {
        font-size: 13.5px;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .opt-sub {
        font-size: 12px;
        color: var(--e360-ink-3);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ask .opt-icon {
        background: linear-gradient(135deg, var(--e360-indigo-600), var(--e360-purple-400));
        color: var(--e360-white);
      }
      .none {
        padding: 14px 12px;
        font-size: 13px;
        color: var(--e360-ink-3);
      }
      .actions {
        display: flex;
        align-items: center;
        gap: 4px;
        flex: none;
      }
      .anchor {
        position: relative;
      }
      .count {
        position: absolute;
        top: 3px;
        right: 2px;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: var(--e360-rose);
        color: var(--e360-white);
        font-size: 10.5px;
        font-weight: 700;
        display: grid;
        place-items: center;
        border: 2px solid var(--e360-surface);
        pointer-events: none;
      }
      .count.bump {
        animation: bump 480ms var(--e360-ease-spring);
      }
      .profile-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        appearance: none;
        border: 1px solid transparent;
        background: transparent;
        padding: 3px 8px 3px 3px;
        border-radius: 999px;
        cursor: pointer;
        font: inherit;
        color: var(--e360-ink-2);
      }
      .profile-btn:hover {
        background: var(--e360-lavender-50);
      }
      .pop {
        position: absolute;
        top: calc(100% + 10px);
        right: 0;
        width: min(400px, calc(100vw - 24px));
        background: var(--e360-surface);
        border: 1px solid var(--e360-line);
        border-radius: var(--e360-radius);
        box-shadow: var(--e360-shadow-lg);
        overflow: hidden;
        animation: drop var(--e360-dur) var(--e360-ease) both;
      }
      .pop-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 14px 16px 8px;
      }
      .pop-head h2 {
        font-size: 15px;
        font-weight: 650;
      }
      .tabs {
        display: flex;
        gap: 6px;
        padding: 0 16px 10px;
      }
      .notif-list {
        list-style: none;
        margin: 0;
        padding: 0 8px 8px;
        max-height: 420px;
        overflow: auto;
      }
      .notif {
        display: flex;
        gap: 12px;
        width: 100%;
        text-align: start;
        appearance: none;
        border: 0;
        background: transparent;
        padding: 10px;
        border-radius: 12px;
        cursor: pointer;
        font: inherit;
        color: var(--e360-ink);
      }
      .notif:hover {
        background: var(--e360-lavender-50);
      }
      .notif .dot {
        flex: none;
        width: 8px;
        height: 8px;
        margin-top: 6px;
        border-radius: 50%;
        background: var(--e360-violet-500);
      }
      .notif.read .dot {
        background: transparent;
      }
      .notif-title {
        font-size: 13.5px;
        font-weight: 600;
      }
      .notif.read .notif-title {
        font-weight: 500;
        color: var(--e360-ink-2);
      }
      .clear-btn {
        width: 30px;
        height: 30px;
      }
      .notif-title,
      .notif-body,
      .notif-time {
        display: block;
      }
      .notif-body {
        font-size: 12.5px;
        color: var(--e360-ink-3);
        margin-top: 2px;
      }
      .notif-time {
        font-size: 11.5px;
        color: var(--e360-ink-4);
        margin-top: 4px;
      }
      .menu {
        width: 260px;
        padding: 8px;
      }
      .menu-user {
        display: flex;
        gap: 12px;
        align-items: center;
        padding: 10px 10px 14px;
        border-bottom: 1px solid var(--e360-line);
        margin-bottom: 6px;
      }
      .menu-user strong {
        display: block;
        font-size: 14px;
      }
      .menu-user span {
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      [role='menuitem'] {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        appearance: none;
        border: 0;
        background: transparent;
        padding: 10px;
        border-radius: 10px;
        cursor: pointer;
        font: inherit;
        font-size: 13.5px;
        color: var(--e360-ink-2);
        text-align: start;
      }
      [role='menuitem']:hover,
      [role='menuitem']:focus-visible {
        background: var(--e360-lavender-50);
        color: var(--e360-indigo-700);
        outline: none;
      }
      .signout {
        border-top: 1px solid var(--e360-line);
        margin-top: 6px;
        padding-top: 6px;
      }
      .mobile-nav {
        display: none;
      }
      .nav-pop {
        left: 0;
        right: auto;
        width: 220px;
        padding: 8px;
      }
      @keyframes drop {
        from {
          opacity: 0;
          transform: translateY(-6px);
        }
      }
      @keyframes bump {
        40% {
          transform: scale(1.35);
        }
      }
      @media (max-width: 1100px) {
        .demo {
          display: none;
        }
      }
      @media (max-width: 960px) {
        nav.desktop {
          display: none;
        }
        .mobile-nav {
          display: block;
        }
        .bar {
          gap: 10px;
        }
      }
      @media (max-width: 560px) {
        .brand-name,
        .profile-btn .chev,
        kbd {
          display: none;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .results,
        .pop,
        .count.bump {
          animation: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.employee = null;
    this.notifications = [];
    this.workItems = [];
    this.activeSection = 'home';
    this.demo = true;
    this._query = '';
    this._results = null;
    this._activeIdx = -1;
    this._searchOpen = false;
    this._panel = null;
    this._notifTab = 'all';
    this._bump = false;
    this._onDocClick = this._onDocClick.bind(this);
    this._onDocKey = this._onDocKey.bind(this);
    this._searchTimer = null;
  }

  connectedCallback() {
    super.connectedCallback();
    if (!isServer) {
      document.addEventListener('click', this._onDocClick);
      document.addEventListener('keydown', this._onDocKey);
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('click', this._onDocClick);
    document.removeEventListener('keydown', this._onDocKey);
    clearTimeout(this._searchTimer);
  }

  willUpdate(changed) {
    if (changed.has('notifications')) {
      const prev = changed.get('notifications');
      const before = prev ? prev.filter(n => n.unread).length : null;
      const now = (this.notifications || []).filter(n => n.unread).length;
      if (before !== null && before !== now) {
        this._bump = true;
      }
    }
  }

  updated() {
    if (this._bump) {
      setTimeout(() => {
        this._bump = false;
      }, 500);
    }
  }

  /** Focus the search box (used by "/" shortcut and from the page). */
  focusSearch(value) {
    const input = this.renderRoot.querySelector('#e360-search');
    if (!input) return;
    if (typeof value === 'string') {
      this._query = value;
      this._runSearch(value);
    }
    input.focus();
  }

  _onDocClick(e) {
    if (!e.composedPath().includes(this)) {
      this._searchOpen = false;
      this._panel = null;
    }
  }

  _onDocKey(e) {
    const path = e.composedPath();
    const typing = path.some(el => el instanceof HTMLElement && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable));
    if (e.key === '/' && !typing) {
      e.preventDefault();
      this.focusSearch();
    }
    if (e.key === 'Escape' && this._panel) {
      const which = this._panel;
      this._panel = null;
      this.updateComplete.then(() => this.renderRoot.querySelector(`[data-trigger='${which}']`)?.focus());
    }
  }

  _navigate(section) {
    this._panel = null;
    emit(this, 'e360:navigate', {section});
  }

  /* ---------- Search ---------- */

  _onInput(e) {
    this._query = e.target.value;
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => this._runSearch(this._query), 120);
  }

  _runSearch(q) {
    this._results = searchAll(q, {workItems: this.workItems || []});
    this._activeIdx = -1;
    this._searchOpen = q.trim().length > 0;
  }

  _flatOptions() {
    const r = this._results;
    const q = this._query.trim();
    if (!r || !q) return [];
    const opts = [];
    r.people.forEach(p => opts.push({group: 'people', type: 'person', id: p.id, title: p.name, sub: `${p.title} · ${p.department}`, icon: 'user-outline', initials: p.initials}));
    r.places.forEach(s =>
      opts.push({
        group: 'places',
        type: 'place',
        id: s.id,
        title: s.name,
        sub: i18n.getMessage('{0} · Building {1}, Floor {2}', [zoneLabel(s.type), s.building, String(s.floor)]),
        icon: 'map-pin-outline'
      })
    );
    r.services.forEach(s => opts.push({group: 'services', type: 'service', id: s.id, title: s.title, sub: s.description, icon: 'grid-outline'}));
    r.policies.forEach(p => opts.push({group: 'policies', type: 'policy', id: p.id, title: p.title, sub: `${p.id} · ${p.category}`, icon: 'document-outline'}));
    r.work.forEach(w => opts.push({group: 'work', type: 'work', id: w.id, title: w.title, sub: w.id, icon: 'clipboard-outline'}));
    opts.push({group: 'ask', type: 'ask', id: 'ask', title: i18n.getMessage('Ask Employee 360: "{0}"', [q]), sub: i18n.getMessage('Get an answer from the concierge'), icon: 'ai-sparkle-outline'});
    return opts;
  }

  _onSearchKey(e) {
    const opts = this._flatOptions();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this._searchOpen = true;
      this._activeIdx = Math.min(opts.length - 1, this._activeIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this._activeIdx = Math.max(-1, this._activeIdx - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const pick = opts[this._activeIdx] || opts.find(o => o.type !== 'ask' && opts.filter(x => x.type !== 'ask').length === 1) || opts[opts.length - 1];
      if (pick) this._select(pick);
    } else if (e.key === 'Escape') {
      if (this._searchOpen) {
        e.stopPropagation();
        this._searchOpen = false;
      } else {
        this._query = '';
      }
    }
  }

  _select(opt) {
    this._searchOpen = false;
    if (opt.type === 'ask') {
      emit(this, 'e360:open', {type: 'ask', query: this._query.trim()});
    } else {
      emit(this, 'e360:open', {type: opt.type, id: opt.id});
    }
    this._query = '';
    this._results = null;
  }

  _renderResults() {
    if (!this._searchOpen) return nothing;
    const opts = this._flatOptions();
    const groups = [
      ['people', i18n.getMessage('People')],
      ['places', i18n.getMessage('Places')],
      ['services', i18n.getMessage('Services')],
      ['policies', i18n.getMessage('Policies & knowledge')],
      ['work', i18n.getMessage('My work')],
      ['ask', i18n.getMessage('Concierge')]
    ];
    const resultCount = opts.length - 1;
    return html`
      <div class="results" id="search-results" role="listbox" tabindex="-1" aria-label=${i18n.getMessage('Search results')}>
        ${resultCount === 0 ? html`<div class="none">${i18n.getMessage('No direct matches. Try asking the concierge.')}</div>` : nothing}
        ${groups.map(([g, label]) => {
          const items = opts.map((o, i) => ({...o, i})).filter(o => o.group === g);
          if (!items.length) return nothing;
          return html`
            <div role="group" aria-label=${label}>
              <div class="group-label" aria-hidden="true">${label}</div>
              ${items.map(
                o => html`
                  <div
                    id=${`opt-${o.i}`}
                    class=${classMap({opt: true, ask: o.type === 'ask'})}
                    role="option"
                    tabindex="-1"
                    data-a11y-skip
                    aria-selected=${o.i === this._activeIdx ? 'true' : 'false'}
                    @mousedown=${e => e.preventDefault()}
                    @click=${() => this._select(o)}
                    @mouseenter=${() => (this._activeIdx = o.i)}
                  >
                    ${o.initials
                      ? html`<span class="e-avatar" aria-hidden="true">${o.initials}</span>`
                      : html`<span class="opt-icon" aria-hidden="true">${icon({name: o.icon, size: 'sm'})}</span>`}
                    <span class="opt-text">
                      <span class="opt-title">${o.title}</span>
                      <span class="opt-sub">${o.sub}</span>
                    </span>
                  </div>
                `
              )}
            </div>
          `;
        })}
      </div>
      <span class="sr-only" role="status" aria-live="polite">
        ${i18n.getMessage('{0} results', [String(resultCount)])}
      </span>
    `;
  }

  /* ---------- Panels ---------- */

  _toggle(panel, e) {
    e.stopPropagation();
    this._panel = this._panel === panel ? null : panel;
    this._searchOpen = false;
    if (this._panel === 'profile' || this._panel === 'nav') {
      this.updateComplete.then(() => this.renderRoot.querySelector('.pop [role="menuitem"]')?.focus());
    }
  }

  _onMenuKey(e) {
    const items = [...this.renderRoot.querySelectorAll('.pop [role="menuitem"]')];
    const idx = items.indexOf(this.renderRoot.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      this._panel = null;
    }
  }

  _profileAction(type) {
    this._panel = null;
    emit(this, 'e360:open', {type});
  }

  _openNotification(n) {
    this._panel = null;
    if (n.unread) emit(this, 'e360:notification-read', {id: n.id});
    emit(this, 'e360:open', n.target);
  }

  _renderNotifications() {
    const list = (this.notifications || []).filter(n => this._notifTab === 'all' || n.unread);
    const unread = (this.notifications || []).filter(n => n.unread).length;
    return html`
      <div class="pop" role="dialog" aria-label=${i18n.getMessage('Notifications')}>
        <div class="pop-head">
          <h2>${i18n.getMessage('Notifications')}</h2>
          <button class="e-btn e-btn-ghost e-btn-sm" ?disabled=${!unread} @click=${() => emit(this, 'e360:notifications-read-all')}>
            ${i18n.getMessage('Mark all read')}
          </button>
        </div>
        <div class="tabs" role="group" aria-label=${i18n.getMessage('Filter notifications')}>
          <button class="e-chip" aria-pressed=${this._notifTab === 'all' ? 'true' : 'false'} @click=${() => (this._notifTab = 'all')}>
            ${i18n.getMessage('All')}
          </button>
          <button class="e-chip" aria-pressed=${this._notifTab === 'unread' ? 'true' : 'false'} @click=${() => (this._notifTab = 'unread')}>
            ${i18n.getMessage('Unread ({0})', [String(unread)])}
          </button>
        </div>
        ${list.length
          ? html`<ul class="notif-list">
              ${list.map(
                n => html`<li>
                  <button class=${classMap({notif: true, read: !n.unread})} @click=${() => this._openNotification(n)}>
                    <span class="dot" aria-hidden="true"></span>
                    <span class="opt-icon" aria-hidden="true">${icon({name: NOTIF_ICON[n.kind] || 'bell-outline', size: 'sm'})}</span>
                    <span class="opt-text">
                      <span class="notif-title">
                        ${n.unread ? html`<span class="sr-only">${i18n.getMessage('Unread:')}</span>` : nothing}${n.title}
                      </span>
                      <span class="notif-body">${n.body}</span>
                      <span class="notif-time">${formatRelativeMinutes(n.minutesAgo)}</span>
                    </span>
                  </button>
                </li>`
              )}
            </ul>`
          : html`<div class="e-empty">
              <span class="e-empty-icon">${icon({name: 'check-outline', size: 'md'})}</span>
              ${i18n.getMessage("You're all caught up.")}
            </div>`}
      </div>
    `;
  }

  _renderProfileMenu() {
    const emp = this.employee;
    return html`
      <div class="pop menu" role="menu" tabindex="-1" aria-label=${i18n.getMessage('Profile menu')} @keydown=${this._onMenuKey}>
        ${emp
          ? html`<div class="menu-user" role="presentation">
              <span class="e-avatar" aria-hidden="true">${emp.initials}</span>
              <div>
                <strong>${emp.name}</strong>
                <span>${emp.designation}</span>
              </div>
            </div>`
          : nothing}
        <button role="menuitem" tabindex="-1" @click=${() => this._profileAction('profile')}>
          ${icon({name: 'user-outline', size: 'sm'})} ${i18n.getMessage('My Profile')}
        </button>
        <button role="menuitem" tabindex="-1" @click=${() => this._profileAction('preferences')}>
          ${icon({name: 'gear-outline', size: 'sm'})} ${i18n.getMessage('My Preferences')}
        </button>
        <button role="menuitem" tabindex="-1" @click=${() => this._profileAction('team')}>
          ${icon({name: 'user-group-outline', size: 'sm'})} ${i18n.getMessage('My Team')}
        </button>
        <div class="signout" role="presentation">
          <button role="menuitem" tabindex="-1" @click=${() => this._profileAction('signout')}>
            ${icon({name: 'arrow-exit-right-outline', size: 'sm'})} ${i18n.getMessage('Sign Out')}
          </button>
        </div>
      </div>
    `;
  }

  render() {
    const unread = (this.notifications || []).filter(n => n.unread).length;
    const emp = this.employee;
    const opts = this._searchOpen ? this._flatOptions() : [];
    return html`
      <header class="bar">
        <div class="mobile-nav anchor">
          <button
            class="e-icon-btn"
            data-trigger="nav"
            aria-label=${i18n.getMessage('Open navigation')}
            aria-haspopup="menu"
            aria-expanded=${this._panel === 'nav' ? 'true' : 'false'}
            @click=${e => this._toggle('nav', e)}
          >
            ${icon({name: 'menu-outline', size: 'md'})}
          </button>
          ${this._panel === 'nav'
            ? html`<div class="pop nav-pop" role="menu" tabindex="-1" aria-label=${i18n.getMessage('Sections')} @keydown=${this._onMenuKey}>
                ${NAV.map(
                  n => html`<button role="menuitem" tabindex="-1" data-a11y-skip aria-current=${this.activeSection === n.id ? 'true' : 'false'} @click=${() => this._navigate(n.id)}>
                    ${n.label()}
                  </button>`
                )}
              </div>`
            : nothing}
        </div>

        <button class="brand" @click=${() => this._navigate('home')} aria-label=${i18n.getMessage('Employee 360 home')}>
          <span class="logo" aria-hidden="true"></span>
          <span class="brand-name">${i18n.getMessage('Employee')} <span>360</span></span>
        </button>
        ${this.demo ? html`<span class="demo" title=${i18n.getMessage('All data in this experience is sample data')}>${i18n.getMessage('Demo data')}</span>` : nothing}

        <nav class="desktop" aria-label=${i18n.getMessage('Primary')}>
          <ul>
            ${NAV.map(
              n => html`<li>
                <button class="nav-link" aria-current=${this.activeSection === n.id ? 'true' : 'false'} @click=${() => this._navigate(n.id)}>
                  ${n.label()}
                </button>
              </li>`
            )}
          </ul>
        </nav>

        <div class="search" role="search">
          <div class="search-box">
            ${icon({name: 'magnifying-glass-outline', size: 'sm'})}
            <label class="sr-only" for="e360-search">${i18n.getMessage('Search people, places, services and policies')}</label>
            <input
              id="e360-search"
              type="text"
              role="combobox"
              autocomplete="off"
              aria-autocomplete="list"
              aria-controls="search-results"
              aria-expanded=${this._searchOpen ? 'true' : 'false'}
              aria-activedescendant=${this._activeIdx >= 0 && opts[this._activeIdx] ? `opt-${this._activeIdx}` : ''}
              placeholder=${i18n.getMessage('Search people, rooms, services, policies…')}
              .value=${this._query}
              @input=${this._onInput}
              @keydown=${this._onSearchKey}
              @focus=${() => this._query.trim() && (this._searchOpen = true)}
            />
            ${this._query
              ? html`<button class="e-icon-btn clear-btn" aria-label=${i18n.getMessage('Clear search')} @click=${() => {
                  this._query = '';
                  this._searchOpen = false;
                }}>${icon({name: 'close-outline', size: 'sm'})}</button>`
              : html`<kbd aria-hidden="true">/</kbd>`}
          </div>
          ${this._renderResults()}
        </div>

        <div class="actions">
          <div class="anchor">
            <button
              class="e-icon-btn"
              data-trigger="notifications"
              aria-label=${unread ? i18n.getMessage('Notifications, {0} unread', [String(unread)]) : i18n.getMessage('Notifications')}
              aria-expanded=${this._panel === 'notifications' ? 'true' : 'false'}
              @click=${e => this._toggle('notifications', e)}
            >
              ${icon({name: 'bell-outline', size: 'md'})}
            </button>
            ${unread ? html`<span class=${classMap({count: true, bump: this._bump})} aria-hidden="true">${unread}</span>` : nothing}
            ${this._panel === 'notifications' ? this._renderNotifications() : nothing}
          </div>
          <button class="e-icon-btn" aria-label=${i18n.getMessage('Help')} @click=${() => emit(this, 'e360:open', {type: 'help'})}>
            ${icon({name: 'circle-info-outline', size: 'md'})}
          </button>
          <div class="anchor">
            <button
              class="profile-btn"
              data-trigger="profile"
              aria-haspopup="menu"
              aria-expanded=${this._panel === 'profile' ? 'true' : 'false'}
              aria-label=${i18n.getMessage('Profile menu for {0}', [emp?.name || ''])}
              @click=${e => this._toggle('profile', e)}
            >
              <span class="e-avatar" aria-hidden="true">${emp?.initials || ''}</span>
              <span class="chev" aria-hidden="true">${icon({name: 'chevron-down-outline', size: 'sm'})}</span>
            </button>
            ${this._panel === 'profile' ? this._renderProfileMenu() : nothing}
          </div>
        </div>
      </header>
    `;
  }
}
