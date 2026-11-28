import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {dueLabel, priorityLabel, statusMeta, typeLabel} from '../utils/labels.js';
import {formatDate} from '../utils/format.js';

/**
 * Work item detail (task / request / approval) with status progression,
 * timeline and contextual, validated actions.
 *
 * @fires e360:work-action {id, kind, payload}
 * @fires e360:open {type, id}
 */
@customElement('e360-work-detail')
export default class E360WorkDetail extends AIUXElement {
  static properties = {
    item: {attribute: false},
    busy: {type: String},
    _comment: {state: true},
    _error: {state: true},
    _touched: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
      }
      .badges {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .desc {
        margin-top: 12px;
        font-size: 14px;
        line-height: 1.55;
        color: var(--e360-ink-2);
      }
      .facts {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        margin-top: 18px;
      }
      .fact {
        padding: 12px 14px;
        border-radius: 14px;
        background: var(--e360-surface-2);
        border: 1px solid var(--e360-line);
      }
      .fact span {
        display: block;
        font-size: 11.5px;
        color: var(--e360-ink-3);
      }
      .fact strong {
        display: block;
        font-size: 13.5px;
        margin-top: 2px;
        overflow-wrap: anywhere;
      }
      h3 {
        font-size: 13px;
        font-weight: 650;
        color: var(--e360-ink-2);
        margin: 24px 0 12px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .stepper {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: 1fr;
        gap: 6px;
      }
      .step {
        display: grid;
        gap: 8px;
        justify-items: start;
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .step .track {
        width: 100%;
        height: 6px;
        border-radius: 6px;
        background: var(--e360-line);
        overflow: hidden;
      }
      .step .track i {
        display: block;
        height: 100%;
        width: 0;
        background: linear-gradient(90deg, var(--e360-indigo-600), var(--e360-purple-400));
        transition: width var(--e360-dur-slow) var(--e360-ease);
      }
      .step.done .track i,
      .step.current .track i {
        width: 100%;
      }
      .step.current .track i {
        width: 55%;
      }
      .step.done,
      .step.current {
        color: var(--e360-ink);
        font-weight: 600;
      }
      .timeline {
        list-style: none;
        margin: 0;
        padding: 0;
        position: relative;
      }
      .timeline::before {
        content: '';
        position: absolute;
        left: 7px;
        top: 6px;
        bottom: 6px;
        width: 2px;
        background: var(--e360-line);
      }
      .tl {
        position: relative;
        padding: 0 0 16px 28px;
      }
      .tl::before {
        content: '';
        position: absolute;
        left: 0;
        top: 3px;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: var(--e360-surface);
        border: 3px solid var(--e360-violet-500);
      }
      .tl:last-child::before {
        background: var(--e360-violet-500);
      }
      .tl strong {
        display: block;
        font-size: 13.5px;
        font-weight: 600;
      }
      .tl span {
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .actions {
        margin-top: 20px;
        padding: 16px;
        border-radius: 18px;
        background: var(--e360-lavender-50);
        border: 1px solid var(--e360-lavender-100);
        display: grid;
        gap: 12px;
      }
      .row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .done-state {
        display: flex;
        gap: 12px;
        align-items: center;
        margin-top: 20px;
        padding: 14px 16px;
        border-radius: 16px;
        background: color-mix(in srgb, var(--e360-success) 10%, var(--e360-white));
        color: var(--e360-success-ink);
        font-weight: 600;
        font-size: 14px;
      }
      .done-state .ok {
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: var(--e360-success);
        color: var(--e360-white);
        animation: pop 500ms var(--e360-ease-spring) both;
      }
      @keyframes pop {
        from {
          transform: scale(0.3);
          opacity: 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .done-state .ok {
          animation: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.item = null;
    this.busy = '';
    this._comment = '';
    this._error = '';
    this._touched = false;
  }

  willUpdate(changed) {
    if (changed.has('item') && changed.get('item')?.id !== this.item?.id) {
      this._comment = '';
      this._error = '';
      this._touched = false;
    }
  }

  _act(kind, payload = {}) {
    this.dispatchEvent(
      new CustomEvent('e360:work-action', {detail: {id: this.item.id, kind, payload}, bubbles: true, composed: true})
    );
  }

  _validateAndAct(kind, {required = false, min = 0, pattern = null, message = ''} = {}) {
    this._touched = true;
    const v = this._comment.trim();
    if ((required && !v) || (min && v.length < min) || (pattern && !pattern.test(v))) {
      this._error = message;
      this.updateComplete.then(() => this.renderRoot.querySelector('#wd-comment')?.focus());
      return;
    }
    this._error = '';
    this._act(kind, {comment: v});
  }

  _field(label, hint, {multiline = true, placeholder = ''} = {}) {
    const invalid = Boolean(this._error);
    return html`
      <div class="e-field">
        <label class="e-label" for="wd-comment">${label}</label>
        ${multiline
          ? html`<textarea
              id="wd-comment"
              class="e-textarea"
              placeholder=${placeholder}
              aria-invalid=${invalid ? 'true' : 'false'}
              aria-describedby="wd-hint wd-err"
              .value=${this._comment}
              @input=${e => (this._comment = e.target.value)}
            ></textarea>`
          : html`<input
              id="wd-comment"
              class="e-input"
              placeholder=${placeholder}
              aria-invalid=${invalid ? 'true' : 'false'}
              aria-describedby="wd-hint wd-err"
              .value=${this._comment}
              @input=${e => (this._comment = e.target.value)}
            />`}
        <span id="wd-hint" class="e-hint">${hint}</span>
        <span id="wd-err" class="e-error" role="alert">${this._error}</span>
      </div>
    `;
  }

  _spin(kind, label) {
    return this.busy === kind ? html`<span class="e-spinner" aria-hidden="true"></span> ${i18n.getMessage('Working…')}` : label;
  }

  _renderActions(item) {
    const busy = Boolean(this.busy);
    switch (item.action) {
      case 'approve':
        return html`<div class="actions">
          ${this._field(i18n.getMessage('Comment'), i18n.getMessage('Required when rejecting. Shared with {0}.', [item.requester || '']))}
          <div class="row">
            <button class="e-btn e-btn-primary" ?disabled=${busy} @click=${() => this._act('approve', {comment: this._comment.trim()})}>
              ${icon({name: 'check-outline', size: 'sm'})} ${this._spin('approve', i18n.getMessage('Approve'))}
            </button>
            <button
              class="e-btn e-btn-danger"
              ?disabled=${busy}
              @click=${() => this._validateAndAct('reject', {required: true, message: i18n.getMessage('Add a comment explaining why you are rejecting.')})}
            >
              ${this._spin('reject', i18n.getMessage('Reject'))}
            </button>
          </div>
        </div>`;
      case 'update-goals':
        return html`<div class="actions">
          ${this._field(i18n.getMessage('Progress summary'), i18n.getMessage('At least 20 characters. Your manager will see this.'), {
            placeholder: i18n.getMessage('e.g. Mobile v2 beta shipped to 2 regions; CSAT at 4.5…')
          })}
          <div class="row">
            <button
              class="e-btn e-btn-primary"
              ?disabled=${busy}
              @click=${() => this._validateAndAct('complete', {min: 20, message: i18n.getMessage('Please write at least 20 characters.')})}
            >
              ${this._spin('complete', i18n.getMessage('Submit goal update'))}
            </button>
          </div>
        </div>`;
      case 'provide-info':
        return html`<div class="actions">
          ${this._field(i18n.getMessage('Cost center'), i18n.getMessage('Format: CC-1234'), {multiline: false, placeholder: 'CC-0000'})}
          <div class="row">
            <button
              class="e-btn e-btn-primary"
              ?disabled=${busy}
              @click=${() => this._validateAndAct('provide-info', {pattern: /^CC-\d{4}$/i, message: i18n.getMessage('Enter a cost center like CC-1234.')})}
            >
              ${this._spin('provide-info', i18n.getMessage('Send to Software Licensing'))}
            </button>
          </div>
        </div>`;
      case 'enroll':
        return html`<div class="actions">
          <p class="e-hint">${i18n.getMessage('Keep your current elections or review plan options before the window closes.')}</p>
          <div class="row">
            <button class="e-btn e-btn-primary" ?disabled=${busy} @click=${() => this._act('complete', {comment: i18n.getMessage('Current elections confirmed')})}>
              ${this._spin('complete', i18n.getMessage('Confirm current elections'))}
            </button>
            <button class="e-btn e-btn-secondary" @click=${() => this._open({type: 'service', id: 'benefits-enrollment'})}>
              ${i18n.getMessage('Compare plans')}
            </button>
          </div>
        </div>`;
      case 'resume-course':
        return html`<div class="actions">
          <p class="e-hint">${i18n.getMessage('Modules 4 and 5 remaining · about 25 minutes.')}</p>
          <div class="row">
            <button class="e-btn e-btn-primary" ?disabled=${busy} @click=${() => this._act('complete', {comment: i18n.getMessage('Course completed')})}>
              ${this._spin('complete', i18n.getMessage('Complete remaining modules'))}
            </button>
          </div>
        </div>`;
      case 'track':
        return html`<div class="actions">
          <p class="e-hint">${i18n.getMessage('This request is being handled by {0}. You will be notified at each stage.', [item.owner])}</p>
          <div class="row">
            <button class="e-btn e-btn-secondary" ?disabled=${busy} @click=${() => this._act('nudge')}>
              ${icon({name: 'bell-outline', size: 'sm'})} ${this._spin('nudge', i18n.getMessage('Request an update'))}
            </button>
          </div>
        </div>`;
      default:
        return html`<div class="actions">
          <div class="row">
            <button class="e-btn e-btn-primary" ?disabled=${busy} @click=${() => this._act('complete')}>
              ${this._spin('complete', i18n.getMessage('Mark complete'))}
            </button>
          </div>
        </div>`;
    }
  }

  _open(target) {
    this.dispatchEvent(new CustomEvent('e360:open', {detail: target, bubbles: true, composed: true}));
  }

  render() {
    const item = this.item;
    if (!item) return nothing;
    const st = statusMeta(item.status);
    const done = item.status === 'completed';
    return html`
      <div class="badges">
        <span class="e-badge tone-${st.tone}">${st.label}</span>
        <span class="e-badge plain tone-neutral">${typeLabel(item.type)}</span>
        <span class="e-badge plain tone-${item.priority === 'high' ? 'danger' : item.priority === 'medium' ? 'warning' : 'neutral'}">${priorityLabel(item.priority)}</span>
      </div>
      <p class="desc">${item.description}</p>

      <div class="facts">
        <div class="fact"><span>${i18n.getMessage('Number')}</span><strong>${item.id}</strong></div>
        <div class="fact"><span>${item.type === 'approval' ? i18n.getMessage('Requested by') : i18n.getMessage('Assigned group')}</span><strong>${item.owner}</strong></div>
        <div class="fact"><span>${i18n.getMessage('Due')}</span><strong>${formatDate(item.due)} · ${dueLabel(item)}</strong></div>
        <div class="fact"><span>${i18n.getMessage('Stage')}</span><strong>${item.stages[item.stage]}</strong></div>
      </div>

      <h3>${i18n.getMessage('Status progression')}</h3>
      <ol class="stepper">
        ${item.stages.map(
          (s, i) => html`<li
            class=${classMap({step: true, done: i < item.stage || done, current: i === item.stage && !done})}
            aria-current=${i === item.stage ? 'step' : 'false'}
          >
            <span class="track"><i></i></span>
            <span>${s}</span>
          </li>`
        )}
      </ol>

      <h3>${i18n.getMessage('Timeline')}</h3>
      <ol class="timeline">
        ${item.timeline.map(
          t => html`<li class="tl">
            <strong>${t.label}</strong>
            <span>${formatDate(t.date)} · ${t.by}</span>
          </li>`
        )}
      </ol>

      ${done
        ? html`<div class="done-state" role="status">
            <span class="ok" aria-hidden="true">${icon({name: 'check-outline', size: 'md'})}</span>
            ${item.decision === 'rejected'
              ? i18n.getMessage('Rejected. The requester has been notified.')
              : item.decision === 'approved'
                ? i18n.getMessage('Approved. The requester has been notified.')
                : i18n.getMessage('Completed. Nice work!')}
          </div>`
        : this._renderActions(item)}
    `;
  }
}
