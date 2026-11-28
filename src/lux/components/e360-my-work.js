import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {repeat} from 'lit/directives/repeat.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {actionLabel, dueLabel, priorityLabel, statusMeta, typeLabel} from '../utils/labels.js';
import {formatDate, prefersReducedMotion} from '../utils/format.js';

const PRIORITY_RANK = {high: 0, medium: 1, low: 2};
const TYPE_ICON = {task: 'clipboard-outline', request: 'ticket-outline', approval: 'circle-check-outline'};

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

/**
 * MyWorkDashboard — metric cards (ActionMetricCard) + prioritised TaskList
 * with filters. Opening an item delegates to the page's contextual drawer.
 *
 * @fires e360:open {type: 'work', id}
 * @fires e360:retry {section: 'work'}
 */
@customElement('e360-my-work')
export default class E360MyWork extends AIUXElement {
  static properties = {
    items: {attribute: false},
    loading: {type: Boolean},
    error: {type: String},
    _filter: {state: true},
    _counts: {state: true}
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
        margin-bottom: 18px;
      }
      .metrics {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 14px;
      }
      .metric {
        position: relative;
        overflow: hidden;
        appearance: none;
        text-align: start;
        font: inherit;
        color: var(--e360-ink);
        display: grid;
        gap: 10px;
        padding: 18px;
        border-radius: var(--e360-radius-lg);
        border: 1px solid var(--e360-line);
        background: var(--e360-surface);
        box-shadow: var(--e360-shadow-sm);
        cursor: pointer;
        transition: transform var(--e360-dur) var(--e360-ease), box-shadow var(--e360-dur) var(--e360-ease),
          border-color var(--e360-dur) var(--e360-ease);
      }
      .metric::after {
        content: '';
        position: absolute;
        right: -30px;
        top: -30px;
        width: 110px;
        height: 110px;
        border-radius: 50%;
        background: color-mix(in srgb, var(--tone) 12%, transparent);
        transition: transform var(--e360-dur-slow) var(--e360-ease);
      }
      .metric:hover {
        transform: translateY(-3px);
        box-shadow: var(--e360-shadow-md);
      }
      .metric:hover::after {
        transform: scale(1.25);
      }
      .metric[aria-pressed='true'] {
        border-color: var(--tone);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 18%, transparent), var(--e360-shadow-md);
      }
      .m-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .m-icon {
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
        border-radius: 12px;
        background: color-mix(in srgb, var(--tone) 14%, var(--e360-white));
        color: var(--tone);
      }
      .m-value {
        font-size: 32px;
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1;
        font-variant-numeric: tabular-nums;
      }
      .m-label {
        font-size: 13px;
        font-weight: 600;
        color: var(--e360-ink-2);
      }
      .m-sub {
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .t-tasks { --tone: var(--e360-indigo-600); }
      .t-requests { --tone: var(--e360-sky); }
      .t-approvals { --tone: var(--e360-violet-500); }
      .t-actions { --tone: var(--e360-amber-500); }

      .panel {
        margin-top: 18px;
        padding: 8px;
      }
      .toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 10px 8px;
        flex-wrap: wrap;
      }
      .filters {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .filters .n {
        font-size: 11px;
        opacity: 0.7;
      }
      .list {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .item {
        display: grid;
        grid-template-columns: 44px minmax(0, 1fr) auto auto;
        align-items: center;
        gap: 14px;
        padding: 14px 12px;
        border-radius: 16px;
        cursor: pointer;
        transition: background-color var(--e360-dur) var(--e360-ease);
        animation: enter 420ms var(--e360-ease) both;
      }
      .item + .item {
        border-top: 1px solid var(--e360-line);
      }
      .item:hover {
        background: var(--e360-surface-2);
      }
      .item.new {
        background: color-mix(in srgb, var(--e360-violet-500) 6%, var(--e360-white));
      }
      .t-icon {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        border-radius: 14px;
        background: var(--e360-lavender-50);
        color: var(--e360-indigo-700);
        position: relative;
      }
      .t-icon .pri {
        position: absolute;
        top: -2px;
        right: -2px;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        border: 2px solid var(--e360-surface);
      }
      .pri.high { background: var(--e360-rose); }
      .pri.medium { background: var(--e360-amber-500); }
      .pri.low { background: var(--e360-neutral); }
      .title-btn {
        appearance: none;
        border: 0;
        background: none;
        padding: 0;
        font: inherit;
        font-size: 14.5px;
        font-weight: 600;
        color: var(--e360-ink);
        text-align: start;
        cursor: pointer;
      }
      .title-btn::after {
        content: '';
        position: absolute;
        inset: 0;
      }
      .item {
        position: relative;
      }
      .desc {
        font-size: 12.5px;
        color: var(--e360-ink-3);
        margin-top: 2px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .meta {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 12px;
        margin-top: 6px;
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .meta .due-hot {
        color: var(--e360-danger-ink);
        font-weight: 600;
      }
      .stages {
        display: flex;
        gap: 3px;
        align-items: center;
      }
      .stages i {
        width: 14px;
        height: 4px;
        border-radius: 4px;
        background: var(--e360-line-strong);
      }
      .stages i.on {
        background: var(--e360-violet-500);
      }
      .act {
        position: relative;
        z-index: 1;
      }
      .sk-row {
        display: grid;
        grid-template-columns: 44px 1fr 90px;
        gap: 14px;
        align-items: center;
        padding: 14px 12px;
      }
      .sk-a { height: 44px; border-radius: 14px; }
      .sk-b { height: 14px; width: 60%; }
      .sk-c { height: 10px; width: 80%; margin-top: 8px; }
      .sk-d { height: 28px; border-radius: 99px; }
      .retry {
        margin-inline-start: auto;
      }
      @keyframes enter {
        from {
          opacity: 0;
          transform: translateY(6px);
        }
      }
      @container (max-width: 900px) {
        .metrics {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @container (max-width: 620px) {
        .item {
          grid-template-columns: 40px minmax(0, 1fr);
        }
        .item .badge-cell,
        .item .act-cell {
          grid-column: 2;
        }
        .desc {
          white-space: normal;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .item {
          animation: none;
        }
        .metric,
        .metric::after {
          transition: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.items = [];
    this.loading = false;
    this.error = '';
    this._filter = 'all';
    this._counts = {tasks: 0, requests: 0, approvals: 0, actions: 0};
    this._animated = false;
    this._io = null;
  }

  _metrics() {
    const open = (this.items || []).filter(i => i.status !== 'completed');
    return {
      tasks: open.filter(i => i.type === 'task').length,
      requests: open.filter(i => i.type === 'request').length,
      approvals: open.filter(i => i.type === 'approval').length,
      actions: open.filter(i => i.needsAction).length,
      dueSoon: open.filter(i => i.type === 'task' && i.dueInDays <= 3).length,
      overdueish: open.filter(i => i.dueInDays <= 1).length
    };
  }

  firstUpdated() {
    this._io = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !this._animated && (this.items || []).length) {
        this._animated = true;
        this._animateCounts();
      }
    });
    this._io.observe(this.renderRoot.querySelector('.metrics'));
  }

  updated(changed) {
    if (changed.has('items')) {
      if (this._animated) {
        const m = this._metrics();
        this._counts = {tasks: m.tasks, requests: m.requests, approvals: m.approvals, actions: m.actions};
      } else if ((this.items || []).length && this._io) {
        // Re-observe so the first intersection with data triggers the count-up.
        const el = this.renderRoot.querySelector('.metrics');
        this._io.unobserve(el);
        this._io.observe(el);
      }
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._io?.disconnect();
    cancelAnimationFrame(this._raf);
  }

  _animateCounts() {
    const target = this._metrics();
    if (prefersReducedMotion()) {
      this._counts = {tasks: target.tasks, requests: target.requests, approvals: target.approvals, actions: target.actions};
      return;
    }
    const start = performance.now();
    const dur = 900;
    const step = now => {
      const t = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      this._counts = {
        tasks: Math.round(target.tasks * e),
        requests: Math.round(target.requests * e),
        approvals: Math.round(target.approvals * e),
        actions: Math.round(target.actions * e)
      };
      if (t < 1) this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  _filtered() {
    const f = this._filter;
    const list = (this.items || []).filter(i => {
      if (f === 'all') return i.status !== 'completed';
      if (f === 'completed') return i.status === 'completed';
      if (f === 'actions') return i.status !== 'completed' && i.needsAction;
      return i.status !== 'completed' && i.type === f;
    });
    return list.sort(
      (a, b) =>
        Number(b.needsAction) - Number(a.needsAction) ||
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        a.dueInDays - b.dueInDays
    );
  }

  _setFilter(f) {
    this._filter = this._filter === f && f !== 'all' ? 'all' : f;
  }

  _open(item) {
    emit(this, 'e360:open', {type: 'work', id: item.id});
  }

  _renderMetric(key, cls, label, iconName, sub, filter) {
    return html`
      <button class="metric ${cls}" aria-pressed=${this._filter === filter ? 'true' : 'false'} @click=${() => this._setFilter(filter)}>
        <span class="m-top">
          <span class="m-label">${label}</span>
          <span class="m-icon" aria-hidden="true">${icon({name: iconName, size: 'sm'})}</span>
        </span>
        <span class="m-value" aria-live="off">${this.loading ? '–' : this._animated ? this._counts[key] : this._metrics()[key]}</span>
        <span class="m-sub">${sub}</span>
      </button>
    `;
  }

  _renderItem(item) {
    const st = statusMeta(item.status);
    const hot = item.status !== 'completed' && item.dueInDays <= 1;
    return html`
      <li class=${classMap({item: true, new: !!item.isNew})}>
        <span class="t-icon" aria-hidden="true">
          ${icon({name: TYPE_ICON[item.type], size: 'md'})}
          <span class="pri ${item.priority}"></span>
        </span>
        <div class="e-text-break">
          <button class="title-btn" @click=${e => {
            e.stopPropagation();
            this._open(item);
          }}>${item.title}</button>
          <p class="desc">${item.description}</p>
          <div class="meta">
            <span>${typeLabel(item.type)} · ${item.id}</span>
            <span>${priorityLabel(item.priority)}</span>
            <span class=${classMap({'due-hot': hot})}>${dueLabel(item)} · ${formatDate(item.due, 'short')}</span>
            <span class="stages" role="img" aria-label=${i18n.getMessage('Stage {0} of {1}: {2}', [String(item.stage + 1), String(item.stages.length), item.stages[item.stage]])}>
              ${item.stages.map((_s, i) => html`<i class=${classMap({on: i <= item.stage})}></i>`)}
            </span>
          </div>
        </div>
        <span class="badge-cell"><span class="e-badge tone-${st.tone}">${st.label}</span></span>
        <span class="act-cell">
          <button
            class=${classMap({'e-btn': true, 'e-btn-sm': true, act: true, 'e-btn-primary': item.needsAction, 'e-btn-secondary': !item.needsAction})}
            aria-label=${i18n.getMessage('{0}: {1}', [actionLabel(item), item.title])}
            @click=${e => {
              e.stopPropagation();
              this._open(item);
            }}
          >
            ${actionLabel(item)}
          </button>
        </span>
      </li>
    `;
  }

  render() {
    const m = this._metrics();
    const list = this._filtered();
    const filters = [
      ['all', i18n.getMessage('All')],
      ['task', i18n.getMessage('My Tasks')],
      ['request', i18n.getMessage('Requests')],
      ['approval', i18n.getMessage('Approvals')],
      ['completed', i18n.getMessage('Completed')]
    ];
    return html`
      <div class="head">
        <div>
          <p class="e-eyebrow">${i18n.getMessage('Unified action center')}</p>
          <h2 class="e-section-title">${i18n.getMessage('My Work')}</h2>
          <p class="e-section-sub">${i18n.getMessage('Everything waiting on you, prioritised.')}</p>
        </div>
      </div>

      <div class="metrics" role="group" aria-label=${i18n.getMessage('Work summary')}>
        ${this._renderMetric('tasks', 't-tasks', i18n.getMessage('My Tasks'), 'clipboard-outline', i18n.getMessage('{0} due within 3 days', [String(m.dueSoon)]), 'task')}
        ${this._renderMetric('requests', 't-requests', i18n.getMessage('My Requests'), 'ticket-outline', i18n.getMessage('Tracking in real time'), 'request')}
        ${this._renderMetric('approvals', 't-approvals', i18n.getMessage('Approvals'), 'circle-check-outline', i18n.getMessage('Awaiting your decision'), 'approval')}
        ${this._renderMetric('actions', 't-actions', i18n.getMessage('Pending Actions'), 'bell-outline', i18n.getMessage('{0} due by tomorrow', [String(m.overdueish)]), 'actions')}
      </div>

      <div class="e-card panel">
        <div class="toolbar">
          <div class="filters" role="group" aria-label=${i18n.getMessage('Filter work items')}>
            ${filters.map(
              ([id, label]) => html`<button class="e-chip" aria-pressed=${this._filter === id ? 'true' : 'false'} @click=${() => (this._filter = id)}>
                ${label}
              </button>`
            )}
            ${this._filter === 'actions'
              ? html`<button class="e-chip" aria-pressed="true" @click=${() => (this._filter = 'all')}>
                  ${i18n.getMessage('Needs my action')} ${icon({name: 'close-outline', size: 'xs'})}
                </button>`
              : nothing}
          </div>
          <span class="e-hint" aria-live="polite">${this.loading ? '' : i18n.getMessage('{0} items', [String(list.length)])}</span>
        </div>

        ${this.error
          ? html`<div class="e-alert" role="alert">
              ${icon({name: 'triangle-exclamation-outline', size: 'sm'})}
              <span>${i18n.getMessage("We couldn't load your work items.")}</span>
              <button class="e-btn e-btn-sm e-btn-danger retry" @click=${() => emit(this, 'e360:retry', {section: 'work'})}>${i18n.getMessage('Retry')}</button>
            </div>`
          : this.loading
            ? html`<div role="status" aria-label=${i18n.getMessage('Loading work items')}>
                ${[1, 2, 3, 4].map(
                  () => html`<div class="sk-row">
                    <div class="e-skeleton sk-a"></div>
                    <div><div class="e-skeleton sk-b"></div><div class="e-skeleton sk-c"></div></div>
                    <div class="e-skeleton sk-d"></div>
                  </div>`
                )}
              </div>`
            : list.length
              ? html`<ul class="list">${repeat(list, i => i.id, i => this._renderItem(i))}</ul>`
              : html`<div class="e-empty">
                  <span class="e-empty-icon">${icon({name: 'check-outline', size: 'lg'})}</span>
                  <strong>${i18n.getMessage('Nothing here')}</strong>
                  <span>${this._filter === 'completed' ? i18n.getMessage('Completed items will appear here.') : i18n.getMessage("You're all caught up in this view.")}</span>
                </div>`}
      </div>
    `;
  }
}
