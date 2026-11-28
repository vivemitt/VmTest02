import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {getFormSchema, validateField} from './service-forms.js';
import {getInfoView, revealSensitive, submitServiceRequest} from '../services/employee-service.js';
import {formatCurrency, formatDate} from '../utils/format.js';
import {statusMeta} from '../utils/labels.js';

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

const CAT_ICON = {pay: 'currency', time: 'calendar-days', hr: 'id', it: 'laptop', career: 'graduation-cap', workplace: 'building'};

/**
 * ServiceExplorer — searchable service cards per category, validated
 * request forms and read-only information views. Lives inside the drawer.
 *
 * @fires e360:request-submitted {item}
 * @fires e360:open {type, id}
 * @fires e360:toast {message, tone}
 */
@customElement('e360-service-explorer')
export default class E360ServiceExplorer extends AIUXElement {
  static properties = {
    categories: {attribute: false},
    services: {attribute: false},
    categoryId: {type: String},
    serviceId: {type: String},
    _query: {state: true},
    _cat: {state: true},
    _service: {state: true},
    _values: {state: true},
    _errors: {state: true},
    _submitting: {state: true},
    _result: {state: true},
    _info: {state: true},
    _infoLoading: {state: true},
    _infoError: {state: true},
    _revealed: {state: true},
    _revealing: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
      }
      .search {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 14px;
        height: 44px;
        border-radius: 14px;
        border: 1px solid var(--e360-line-strong);
        color: var(--e360-ink-3);
      }
      .search:focus-within {
        border-color: var(--e360-violet-500);
        box-shadow: var(--e360-ring);
      }
      .search input {
        flex: 1;
        border: 0;
        outline: none;
        font: inherit;
        font-size: 14px;
        background: transparent;
        color: var(--e360-ink);
      }
      .cats {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        padding: 12px 0 4px;
        scrollbar-width: thin;
      }
      .cats .e-chip {
        flex: none;
      }
      .list {
        list-style: none;
        margin: 14px 0 0;
        padding: 0;
        display: grid;
        gap: 10px;
      }
      .svc {
        width: 100%;
        display: grid;
        grid-template-columns: 42px 1fr auto;
        gap: 12px;
        align-items: center;
        text-align: start;
        appearance: none;
        font: inherit;
        color: var(--e360-ink);
        padding: 14px;
        border-radius: 16px;
        border: 1px solid var(--e360-line);
        background: var(--e360-surface);
        cursor: pointer;
        transition: transform var(--e360-dur) var(--e360-ease), border-color var(--e360-dur) var(--e360-ease),
          box-shadow var(--e360-dur) var(--e360-ease);
      }
      .svc:hover {
        transform: translateY(-2px);
        border-color: var(--e360-lavender-300);
        box-shadow: var(--e360-shadow-md);
      }
      .svc-icon {
        width: 42px;
        height: 42px;
        border-radius: 13px;
        display: grid;
        place-items: center;
        background: var(--e360-lavender-50);
        color: var(--e360-indigo-700);
      }
      .svc strong {
        display: block;
        font-size: 14px;
      }
      .svc span.d {
        display: block;
        font-size: 12.5px;
        color: var(--e360-ink-3);
        margin-top: 2px;
      }
      .kind {
        font-size: 11px;
        color: var(--e360-ink-3);
        display: flex;
        align-items: center;
        gap: 4px;
        white-space: nowrap;
      }
      .back {
        margin-bottom: 14px;
        margin-inline-start: -8px;
      }
      .svc-head h3 {
        font-size: 18px;
        font-weight: 650;
      }
      .svc-head p {
        font-size: 13.5px;
        color: var(--e360-ink-3);
        margin-top: 4px;
      }
      form {
        display: grid;
        gap: 16px;
        margin-top: 18px;
      }
      .notice {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        padding: 12px 14px;
        border-radius: 14px;
        font-size: 12.5px;
        background: var(--e360-lavender-50);
        color: var(--e360-indigo-800);
      }
      fieldset {
        border: 0;
        padding: 0;
        margin: 0;
        display: grid;
        gap: 8px;
      }
      legend {
        padding: 0;
        margin-bottom: 6px;
      }
      .radio,
      .check {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid var(--e360-line-strong);
        font-size: 13.5px;
        cursor: pointer;
      }
      .radio:has(input:checked) {
        border-color: var(--e360-violet-500);
        background: var(--e360-lavender-50);
      }
      .check {
        border: 0;
        padding: 4px 0;
      }
      input[type='radio'],
      input[type='checkbox'] {
        accent-color: var(--e360-violet-500);
        width: 18px;
        height: 18px;
        margin: 0;
      }
      .form-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      .form-actions.spaced {
        margin-top: 16px;
      }
      .summary-err {
        font-size: 13px;
      }
      .success {
        display: grid;
        justify-items: center;
        text-align: center;
        gap: 10px;
        padding: 26px 10px;
      }
      .burst {
        position: relative;
        width: 76px;
        height: 76px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: var(--e360-white);
        background: linear-gradient(135deg, var(--e360-success), var(--e360-teal));
        animation: pop 560ms var(--e360-ease-spring) both;
      }
      .burst::before,
      .burst::after {
        content: '';
        position: absolute;
        inset: -10px;
        border-radius: 50%;
        border: 2px solid var(--e360-success);
        opacity: 0;
        animation: ring 900ms var(--e360-ease) 200ms both;
      }
      .burst::after {
        animation-delay: 380ms;
      }
      .success h3 {
        font-size: 18px;
      }
      .success p {
        font-size: 13.5px;
        color: var(--e360-ink-3);
        max-width: 340px;
      }
      .num {
        font-family: ui-monospace, monospace;
        font-size: 13px;
        padding: 4px 10px;
        border-radius: 8px;
        background: var(--e360-lavender-50);
        color: var(--e360-indigo-700);
      }
      .info-list {
        list-style: none;
        padding: 0;
        margin: 16px 0 0;
        display: grid;
        gap: 8px;
      }
      .info-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 14px;
        border: 1px solid var(--e360-line);
        font-size: 13.5px;
      }
      .info-row .grow {
        flex: 1;
        min-width: 0;
      }
      .info-row small {
        display: block;
        color: var(--e360-ink-3);
        font-size: 12px;
      }
      .masked {
        font-variant-numeric: tabular-nums;
        font-weight: 600;
        letter-spacing: 0.04em;
      }
      .bar {
        height: 8px;
        border-radius: 8px;
        background: var(--e360-lavender-100);
        overflow: hidden;
        margin-top: 6px;
      }
      .bar i {
        display: block;
        height: 100%;
        width: var(--w);
        background: linear-gradient(90deg, var(--e360-indigo-600), var(--e360-purple-400));
        border-radius: inherit;
      }
      .path {
        display: grid;
        gap: 10px;
        margin-top: 16px;
      }
      .path-step {
        display: flex;
        gap: 12px;
        align-items: center;
        padding: 12px 14px;
        border-radius: 14px;
        border: 1px dashed var(--e360-line-strong);
        font-size: 13.5px;
      }
      .path-step.now {
        border-style: solid;
        border-color: var(--e360-violet-500);
        background: var(--e360-lavender-50);
        font-weight: 600;
      }
      .week {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 8px;
        margin-top: 16px;
      }
      .day {
        display: grid;
        gap: 6px;
        justify-items: center;
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .day i {
        width: 100%;
        height: 60px;
        border-radius: 10px;
        background: var(--e360-lavender-50);
      }
      .day.in i {
        background: linear-gradient(180deg, var(--e360-violet-500), var(--e360-indigo-600));
      }
      @keyframes pop {
        from {
          transform: scale(0.3);
          opacity: 0;
        }
      }
      @keyframes ring {
        0% {
          opacity: 0.8;
          transform: scale(0.8);
        }
        100% {
          opacity: 0;
          transform: scale(1.5);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .burst,
        .burst::before,
        .burst::after {
          animation: none;
        }
        .svc {
          transition: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.categories = [];
    this.services = [];
    this.categoryId = 'all';
    this.serviceId = '';
    this._query = '';
    this._cat = 'all';
    this._service = null;
    this._values = {};
    this._errors = {};
    this._submitting = false;
    this._result = null;
    this._info = null;
    this._infoLoading = false;
    this._infoError = '';
    this._revealed = {};
    this._revealing = '';
  }

  willUpdate(changed) {
    if (changed.has('categoryId') || changed.has('serviceId') || changed.has('services')) {
      this._cat = this.categoryId || 'all';
      const svc = this.serviceId ? (this.services || []).find(s => s.id === this.serviceId) : null;
      if (svc && svc.id !== this._service?.id) this._select(svc, false);
      if (!this.serviceId && changed.has('serviceId')) this._service = null;
    }
  }

  _select(svc, user = true) {
    if (svc.kind === 'map') {
      emit(this, 'e360:open', {type: 'map-intent', intent: svc.mapIntent});
      return;
    }
    this._service = svc;
    this._values = {};
    this._errors = {};
    this._result = null;
    this._info = null;
    this._infoError = '';
    this._revealed = {};
    if (svc.kind === 'info') this._loadInfo(svc.view);
    if (user) this.updateComplete.then(() => this.renderRoot.querySelector('.back')?.focus());
  }

  async _loadInfo(view) {
    this._infoLoading = true;
    this._infoError = '';
    try {
      this._info = await getInfoView(view);
    } catch (_e) {
      this._infoError = i18n.getMessage("We couldn't load this information. Please try again.");
    } finally {
      this._infoLoading = false;
    }
  }

  _back() {
    this._service = null;
    this._result = null;
    this.updateComplete.then(() => this.renderRoot.querySelector('#svc-search')?.focus());
  }

  _filtered() {
    const q = this._query.trim().toLowerCase();
    return (this.services || []).filter(
      s => (this._cat === 'all' || s.category === this._cat) && (!q || s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q))
    );
  }

  /* ---------- Forms ---------- */

  _setValue(name, value) {
    this._values = {...this._values, [name]: value};
    if (this._errors[name]) {
      const schema = getFormSchema(this._service.fields);
      const field = schema.fields.find(f => f.name === name);
      this._errors = {...this._errors, [name]: validateField(field, this._values)};
    }
  }

  _blur(field) {
    this._errors = {...this._errors, [field.name]: validateField(field, this._values)};
  }

  async _submit(e) {
    e.preventDefault();
    const schema = getFormSchema(this._service.fields);
    const errors = {};
    schema.fields.forEach(f => {
      const msg = validateField(f, this._values);
      if (msg) errors[f.name] = msg;
    });
    this._errors = errors;
    const first = schema.fields.find(f => errors[f.name]);
    if (first) {
      this.updateComplete.then(() => this.renderRoot.querySelector(`[name="${first.name}"]`)?.focus());
      return;
    }
    this._submitting = true;
    try {
      const item = await submitServiceRequest(this._service.id, {...this._values, __summary: schema.summary(this._values)});
      this._result = item;
      emit(this, 'e360:request-submitted', {item});
    } catch (_err) {
      this._errors = {__form: i18n.getMessage('Submission failed. Your answers are saved — please try again.')};
    } finally {
      this._submitting = false;
    }
  }

  _renderField(f) {
    const id = `f-${f.name}`;
    const err = this._errors[f.name];
    const describedBy = `${id}-hint ${id}-err`;
    const common = {invalid: err ? 'true' : 'false'};
    let control;
    if (f.type === 'select') {
      control = html`<select
        id=${id}
        name=${f.name}
        class="e-select"
        aria-invalid=${common.invalid}
        aria-describedby=${describedBy}
        aria-required=${f.required ? 'true' : 'false'}
        @change=${e => this._setValue(f.name, e.target.value)}
        @blur=${() => this._blur(f)}
      >
        <option value="" ?selected=${!this._values[f.name]}>${i18n.getMessage('Select…')}</option>
        ${f.options.map(o => html`<option value=${o.value} ?selected=${this._values[f.name] === o.value}>${o.label}</option>`)}
      </select>`;
    } else if (f.type === 'textarea') {
      control = html`<textarea
        id=${id}
        name=${f.name}
        class="e-textarea"
        aria-invalid=${common.invalid}
        aria-describedby=${describedBy}
        aria-required=${f.required ? 'true' : 'false'}
        .value=${this._values[f.name] || ''}
        @input=${e => this._setValue(f.name, e.target.value)}
        @blur=${() => this._blur(f)}
      ></textarea>`;
    } else if (f.type === 'checkbox') {
      return html`<div class="e-field">
        <label class="check">
          <input
            type="checkbox"
            name=${f.name}
            aria-invalid=${common.invalid}
            aria-describedby=${`${id}-err`}
            .checked=${Boolean(this._values[f.name])}
            @change=${e => this._setValue(f.name, e.target.checked)}
          />
          ${f.label}
        </label>
        <span id=${`${id}-err`} class="e-error">${err || ''}</span>
      </div>`;
    } else if (f.type === 'radio') {
      return html`<fieldset aria-describedby=${`${id}-err`} aria-invalid=${common.invalid}>
        <legend class="e-label">${f.label}${f.required ? html` <span aria-hidden="true">*</span>` : nothing}</legend>
        ${f.options.map(
          o => html`<label class="radio">
            <input
              type="radio"
              name=${f.name}
              value=${o.value}
              .checked=${this._values[f.name] === o.value}
              @change=${() => this._setValue(f.name, o.value)}
            />
            ${o.label}
          </label>`
        )}
        <span id=${`${id}-err`} class="e-error">${err || ''}</span>
      </fieldset>`;
    } else {
      control = html`<input
        id=${id}
        name=${f.name}
        class="e-input"
        type=${f.type}
        inputmode=${f.inputmode || (f.type === 'number' ? 'decimal' : 'text')}
        autocomplete=${f.type === 'password' ? 'off' : f.autocomplete || 'off'}
        aria-invalid=${common.invalid}
        aria-describedby=${describedBy}
        aria-required=${f.required ? 'true' : 'false'}
        .value=${this._values[f.name] || ''}
        @input=${e => this._setValue(f.name, e.target.value)}
        @blur=${() => this._blur(f)}
      />`;
    }
    return html`<div class="e-field">
      <label class="e-label" for=${id}>${f.label}${f.required ? html` <span aria-hidden="true">*</span>` : nothing}</label>
      ${control}
      <span id=${`${id}-hint`} class="e-hint">${f.hint || ''}</span>
      <span id=${`${id}-err`} class="e-error">${err || ''}</span>
    </div>`;
  }

  _renderForm() {
    const schema = getFormSchema(this._service.fields);
    if (this._result) {
      return html`<div class="success" role="status">
        <span class="burst" aria-hidden="true">${icon({name: 'check-outline', size: 'xl'})}</span>
        <h3>${i18n.getMessage('Request submitted')}</h3>
        <span class="num">${this._result.id}</span>
        <p>${i18n.getMessage('{0} will pick this up. Track progress anytime in My Work.', [this._result.owner])}</p>
        <div class="form-actions">
          <button class="e-btn e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'work', id: this._result.id})}>${i18n.getMessage('Track request')}</button>
          <button class="e-btn e-btn-ghost" @click=${this._back}>${i18n.getMessage('Back to services')}</button>
        </div>
      </div>`;
    }
    const errCount = Object.entries(this._errors).filter(([k, v]) => v && k !== '__form').length;
    return html`
      <form novalidate @submit=${this._submit} aria-label=${this._service.title}>
        ${schema.notice ? html`<div class="notice">${icon({name: 'lock-outline', size: 'sm'})}<span>${schema.notice}</span></div>` : nothing}
        ${schema.fields.map(f => this._renderField(f))}
        ${errCount ? html`<div class="e-error summary-err" role="alert">${i18n.getMessage('Please fix {0} highlighted fields.', [String(errCount)])}</div>` : nothing}
        ${this._errors.__form ? html`<div class="e-alert" role="alert">${this._errors.__form}</div>` : nothing}
        <div class="form-actions">
          <button class="e-btn e-btn-primary" type="submit" ?disabled=${this._submitting}>
            ${this._submitting ? html`<span class="e-spinner" aria-hidden="true"></span> ${i18n.getMessage('Submitting…')}` : schema.submitLabel}
          </button>
          <button class="e-btn e-btn-ghost" type="button" @click=${this._back}>${i18n.getMessage('Cancel')}</button>
        </div>
        <p class="e-hint">${i18n.getMessage('Demo: requests are stored for this session only and not sent to ServiceNow.')}</p>
      </form>
    `;
  }

  /* ---------- Info views ---------- */

  async _reveal(field) {
    this._revealing = field;
    try {
      const value = await revealSensitive(field);
      this._revealed = {...this._revealed, [field]: value};
    } catch (_e) {
      emit(this, 'e360:toast', {message: i18n.getMessage("Couldn't reveal this value. Try again."), tone: 'error'});
    } finally {
      this._revealing = '';
    }
  }

  _download(name, body) {
    const blob = new Blob([body], {type: 'text/plain'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    emit(this, 'e360:toast', {message: i18n.getMessage('Downloaded {0} (sample document).', [name]), tone: 'success'});
  }

  async _careerConversation() {
    this._submitting = true;
    try {
      const item = await submitServiceRequest('career-development', {__summary: i18n.getMessage('Career conversation with People Partner')});
      emit(this, 'e360:request-submitted', {item});
      emit(this, 'e360:toast', {message: i18n.getMessage('Career conversation requested ({0}).', [item.id]), tone: 'success'});
    } catch (_e) {
      emit(this, 'e360:toast', {message: i18n.getMessage('Request failed. Please try again.'), tone: 'error'});
    } finally {
      this._submitting = false;
    }
  }

  _renderInfo() {
    if (this._infoLoading) {
      return html`<div role="status" aria-label=${i18n.getMessage('Loading')} class="info-list">
        ${[1, 2, 3].map(() => html`<div class="e-skeleton info-row"></div>`)}
      </div>`;
    }
    if (this._infoError) {
      return html`<div class="e-alert" role="alert">
        <span>${this._infoError}</span>
        <button class="e-btn e-btn-sm e-btn-danger" @click=${() => this._loadInfo(this._service.view)}>${i18n.getMessage('Retry')}</button>
      </div>`;
    }
    const info = this._info;
    if (!info) return nothing;
    const revealBtn = (field, label) => html`<button class="e-btn e-btn-sm e-btn-secondary" ?disabled=${this._revealing === field} @click=${() => this._reveal(field)}>
      ${icon({name: 'eye-outline', size: 'sm'})} ${this._revealing === field ? i18n.getMessage('Verifying…') : label}
    </button>`;
    switch (info.view) {
      case 'payslips':
        return html`<ul class="info-list">
          ${info.payslips.map(
            p => html`<li class="info-row">
              ${icon({name: 'receipt-pencil-outline', size: 'md'})}
              <span class="grow">${p.period}<small>${i18n.getMessage('Paid {0}', [formatDate(p.payDate)])}</small></span>
              <button class="e-btn e-btn-sm e-btn-ghost" @click=${() => this._download(`payslip-${p.id}.txt`, `Northwind Labs — Payslip ${p.period}\nEmployee: Alex Morgan\n(Sample document generated by Employee 360 demo)`)}>
                ${icon({name: 'download-outline', size: 'sm'})} ${i18n.getMessage('Download')}
              </button>
            </li>`
          )}
        </ul>`;
      case 'compensation': {
        const base = this._revealed.annualBase;
        return html`<ul class="info-list">
          <li class="info-row">
            <span class="grow">${i18n.getMessage('Annual base salary')}<small>${i18n.getMessage('Hidden by default to protect your privacy')}</small></span>
            ${base ? html`<span class="masked">${formatCurrency(base.amount, base.currency)}</span>` : revealBtn('annualBase', i18n.getMessage('Show'))}
          </li>
          <li class="info-row"><span class="grow">${i18n.getMessage('Bonus target')}</span><strong>15%</strong></li>
          <li class="info-row"><span class="grow">${i18n.getMessage('Next equity vest')}<small>${i18n.getMessage('Quarterly vesting schedule')}</small></span><strong>${i18n.getMessage('In 38 days')}</strong></li>
        </ul>`;
      }
      case 'tax':
        return html`<ul class="info-list">
          ${['W-2 2025', i18n.getMessage('Withholding certificate'), i18n.getMessage('Benefits tax statement 2025')].map(
            d => html`<li class="info-row">
              ${icon({name: 'document-outline', size: 'md'})}<span class="grow">${d}</span>
              <button class="e-btn e-btn-sm e-btn-ghost" @click=${() => this._download(`${d.replace(/\s+/g, '-').toLowerCase()}.txt`, `${d}\n(Sample document generated by Employee 360 demo)`)}>
                ${icon({name: 'download-outline', size: 'sm'})} ${i18n.getMessage('Download')}
              </button>
            </li>`
          )}
        </ul>`;
      case 'benefits':
        return html`
          <div class="notice">${icon({name: 'clock-outline', size: 'sm'})}<span>${i18n.getMessage('Open enrollment closes in {0} days.', [String(info.benefits.enrollmentWindowCloses)])}</span></div>
          <ul class="info-list">
            ${info.benefits.plans.map(p => html`<li class="info-row"><span class="grow"><strong>${p.kind}</strong> · ${p.name}<small>${p.coverage}</small></span></li>`)}
          </ul>
          <div class="form-actions spaced">
            <button class="e-btn e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'work', id: 'TASK0019367'})}>${i18n.getMessage('Confirm or change elections')}</button>
            <button class="e-btn e-btn-ghost" @click=${() => emit(this, 'e360:ask', {query: 'Tell me about my benefits'})}>${i18n.getMessage('Ask a question')}</button>
          </div>`;
      case 'leave':
        return html`
          <ul class="info-list">
            ${info.leave.breakdown.map(
              b => html`<li class="info-row"><span class="grow">${b.type}
                <span class="bar" role="meter" aria-label=${b.type} aria-valuemin="0" aria-valuemax=${b.total} aria-valuenow=${b.available} style=${`--w:${(b.available / b.total) * 100}%`}><i></i></span></span>
                <strong>${i18n.getMessage('{0} of {1}', [String(b.available), String(b.total)])}</strong></li>`
            )}
          </ul>
          <div class="form-actions spaced">
            <button class="e-btn e-btn-primary" @click=${() => this._select(this.services.find(s => s.id === 'apply-leave'))}>${i18n.getMessage('Apply for leave')}</button>
          </div>`;
      case 'attendance':
        return html`
          <p class="e-hint">${i18n.getMessage('This week · anchor days are Tuesday and Wednesday')}</p>
          <div class="week" role="list">
            ${[
              [i18n.getMessage('Mon'), false],
              [i18n.getMessage('Tue'), true],
              [i18n.getMessage('Wed'), true],
              [i18n.getMessage('Thu'), true],
              [i18n.getMessage('Fri'), false]
            ].map(([d, on]) => html`<div role="listitem" data-a11y-skip class=${classMap({day: true, in: on})}><i></i>${d}<span class="sr-only">${on ? i18n.getMessage('In office') : i18n.getMessage('Remote')}</span></div>`)}
          </div>
          <ul class="info-list"><li class="info-row"><span class="grow">${i18n.getMessage('Anchor-day attendance this month')}</span><strong>7 / 8</strong></li></ul>`;
      case 'holidays':
        return html`<ul class="info-list">
          ${info.holidays.map(h => html`<li class="info-row">${icon({name: 'calendar-outline', size: 'md'})}<span class="grow">${h.name}</span><strong>${formatDate(h.date, 'long')}</strong></li>`)}
        </ul>`;
      case 'itTickets':
        return html`<ul class="info-list">
          ${info.tickets.map(t => {
            const st = statusMeta(t.status);
            return html`<li class="info-row">
              <span class="grow">${t.title}<small>${t.id}</small></span>
              <span class="e-badge tone-${st.tone}">${st.label}</span>
              <button class="e-btn e-btn-sm e-btn-ghost" @click=${() => emit(this, 'e360:open', {type: 'work', id: t.id})}>${i18n.getMessage('Open')}</button>
            </li>`;
          })}
        </ul>`;
      case 'learning':
        return html`<ul class="info-list">
          ${info.learning.inProgress.map(
            c => html`<li class="info-row"><span class="grow">${c.title}
              <span class="bar" role="meter" aria-label=${c.title} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${c.progress} style=${`--w:${c.progress}%`}><i></i></span></span>
              <strong>${c.progress}%</strong></li>`
          )}
        </ul>
        <div class="form-actions spaced">
          <button class="e-btn e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'work', id: 'TASK0019311'})}>${i18n.getMessage('Resume mandatory course')}</button>
          <button class="e-btn e-btn-ghost" @click=${() => this._select(this.services.find(s => s.id === 'training-registration'))}>${i18n.getMessage('Register for a program')}</button>
        </div>`;
      case 'career':
        return html`
          <div class="path">
            <div class="path-step">${icon({name: 'flag-outline', size: 'sm'})} ${i18n.getMessage('Product Manager · completed')}</div>
            <div class="path-step now">${icon({name: 'user-outline', size: 'sm'})} ${i18n.getMessage('Senior Product Manager · you are here')}</div>
            <div class="path-step">${icon({name: 'target-outline', size: 'sm'})} ${i18n.getMessage('Group Product Manager · next step (skills match 74%)')}</div>
          </div>
          <div class="form-actions spaced">
            <button class="e-btn e-btn-primary" ?disabled=${this._submitting} @click=${this._careerConversation}>
              ${this._submitting ? html`<span class="e-spinner" aria-hidden="true"></span>` : nothing} ${i18n.getMessage('Book a career conversation')}
            </button>
          </div>`;
      case 'goals':
        return html`<ul class="info-list">
          ${info.goals.items.map(
            g => html`<li class="info-row"><span class="grow">${g.title}
              <span class="bar" role="meter" aria-label=${g.title} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${g.progress} style=${`--w:${g.progress}%`}><i></i></span></span>
              <strong>${g.progress}%</strong></li>`
          )}
        </ul>
        <div class="form-actions spaced">
          <button class="e-btn e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'work', id: 'TASK0019284'})}>${i18n.getMessage('Update goals')}</button>
        </div>`;
      default:
        return nothing;
    }
  }

  render() {
    if (this._service) {
      const s = this._service;
      return html`
        <button class="e-btn e-btn-ghost e-btn-sm back" @click=${this._back}>
          ${icon({name: 'arrow-left-outline', size: 'sm'})} ${i18n.getMessage('All services')}
        </button>
        <div class="svc-head">
          <h3>${s.title}</h3>
          <p>${s.description}</p>
        </div>
        ${s.kind === 'form' ? this._renderForm() : this._renderInfo()}
      `;
    }
    const list = this._filtered();
    return html`
      <div class="search">
        ${icon({name: 'magnifying-glass-outline', size: 'sm'})}
        <label for="svc-search" class="sr-only">${i18n.getMessage('Search services')}</label>
        <input id="svc-search" type="search" placeholder=${i18n.getMessage('Search services…')} .value=${this._query} @input=${e => (this._query = e.target.value)} />
      </div>
      <div class="cats" role="group" aria-label=${i18n.getMessage('Categories')}>
        <button class="e-chip" aria-pressed=${this._cat === 'all' ? 'true' : 'false'} @click=${() => (this._cat = 'all')}>${i18n.getMessage('All')}</button>
        ${(this.categories || []).map(
          c => html`<button class="e-chip" aria-pressed=${this._cat === c.id ? 'true' : 'false'} @click=${() => (this._cat = c.id)}>${c.title}</button>`
        )}
      </div>
      <p class="e-hint" aria-live="polite">${i18n.getMessage('{0} services', [String(list.length)])}</p>
      ${list.length
        ? html`<ul class="list">
            ${list.map(
              s => html`<li>
                <button class="svc" @click=${() => this._select(s)}>
                  <span class="svc-icon" aria-hidden="true">${icon({name: `${CAT_ICON[s.category]}-outline`, size: 'md'})}</span>
                  <span><strong>${s.title}</strong><span class="d">${s.description}</span></span>
                  <span class="kind">
                    ${s.kind === 'map'
                      ? html`${icon({name: 'map-outline', size: 'xs'})} ${i18n.getMessage('Map')}`
                      : s.kind === 'form'
                        ? html`${icon({name: 'pencil-outline', size: 'xs'})} ${i18n.getMessage('Request')}`
                        : html`${icon({name: 'eye-outline', size: 'xs'})} ${i18n.getMessage('View')}`}
                  </span>
                </button>
              </li>`
            )}
          </ul>`
        : html`<div class="e-empty">
            <span class="e-empty-icon">${icon({name: 'magnifying-glass-outline', size: 'lg'})}</span>
            <strong>${i18n.getMessage('No services match "{0}"', [this._query])}</strong>
            <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => emit(this, 'e360:ask', {query: this._query})}>${i18n.getMessage('Ask Employee 360 instead')}</button>
          </div>`}
    `;
  }
}
