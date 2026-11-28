import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {formatDate} from '../utils/format.js';
import {registerForEvent, revealSensitive, submitSurvey} from '../services/employee-service.js';
import {setSimulatedFailures, simulatedFailuresEnabled} from '../services/service-config.js';

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

const onboardingSteps = () => [
  i18n.getMessage('Sign your offer and policies'),
  i18n.getMessage('Collect laptop and badge'),
  i18n.getMessage('Set up accounts and MFA'),
  i18n.getMessage('Enroll in benefits'),
  i18n.getMessage('Meet your onboarding buddy'),
  i18n.getMessage('Complete compliance training'),
  i18n.getMessage('30-day check-in with your manager')
];

/**
 * Contextual drawer bodies for profile, team, people, preferences, help,
 * policies, events, announcements, onboarding, pulse survey and sign-out.
 *
 * @fires e360:open {type, id}
 * @fires e360:toast {message, tone}
 * @fires e360:event-registered {id, registered}
 * @fires e360:preferences-saved {prefs}
 * @fires e360:close-drawer
 */
@customElement('e360-drawer-views')
export default class E360DrawerViews extends AIUXElement {
  static properties = {
    view: {type: String},
    data: {attribute: false},
    _bank: {state: true},
    _busy: {state: true},
    _prefs: {state: true},
    _answers: {state: true},
    _surveyErr: {state: true},
    _surveyDone: {state: true},
    _helpful: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
      }
      .sec {
        margin-top: 20px;
      }
      .sec h3 {
        font-size: 11.5px;
        font-weight: 650;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--e360-ink-3);
        margin-bottom: 10px;
      }
      .hero {
        display: flex;
        gap: 14px;
        align-items: center;
      }
      .hero .e-avatar {
        width: 64px;
        height: 64px;
        font-size: 22px;
      }
      .hero h3 {
        font-size: 18px;
      }
      .hero p {
        font-size: 13px;
        color: var(--e360-ink-3);
      }
      .kv {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .kv div {
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--e360-surface-2);
        border: 1px solid var(--e360-line);
        min-width: 0;
      }
      .kv span {
        display: block;
        font-size: 11px;
        color: var(--e360-ink-3);
      }
      .kv strong {
        font-size: 13.5px;
        overflow-wrap: anywhere;
      }
      .list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 8px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        border-radius: 14px;
        border: 1px solid var(--e360-line);
      }
      .row .grow {
        flex: 1;
        min-width: 0;
      }
      .row small {
        display: block;
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .kv .span {
        grid-column: 1 / -1;
      }
      .narrow {
        max-width: 160px;
      }
      .acts.tight {
        margin-top: 0;
      }
      .acts {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 16px;
      }
      .toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 0;
        border-bottom: 1px solid var(--e360-line);
        font-size: 14px;
      }
      .toggle small {
        display: block;
        font-size: 12px;
        color: var(--e360-ink-3);
      }
      .switch {
        appearance: none;
        position: relative;
        flex: none;
        width: 44px;
        height: 26px;
        border-radius: 999px;
        border: 0;
        background: var(--e360-line-strong);
        cursor: pointer;
        transition: background-color var(--e360-dur) var(--e360-ease);
      }
      .switch::after {
        content: '';
        position: absolute;
        top: 3px;
        left: 3px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: var(--e360-white);
        box-shadow: var(--e360-shadow-xs);
        transition: transform var(--e360-dur) var(--e360-ease);
      }
      .switch[aria-checked='true'] {
        background: var(--e360-violet-500);
      }
      .switch[aria-checked='true']::after {
        transform: translateX(18px);
      }
      .doc {
        font-size: 14px;
        line-height: 1.6;
        color: var(--e360-ink-2);
      }
      .doc ul {
        padding-inline-start: 20px;
        display: grid;
        gap: 6px;
      }
      .meta {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
      kbd {
        font: inherit;
        font-size: 12px;
        padding: 2px 8px;
        border: 1px solid var(--e360-line-strong);
        border-radius: 6px;
        background: var(--e360-surface-2);
      }
      .check {
        display: grid;
        place-items: center;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: var(--e360-success);
        color: var(--e360-white);
        flex: none;
      }
      .progress {
        height: 10px;
        border-radius: 10px;
        background: var(--e360-lavender-100);
        overflow: hidden;
      }
      .progress i {
        display: block;
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, var(--e360-success), var(--e360-teal));
      }
      fieldset {
        border: 0;
        margin: 0 0 16px;
        padding: 0;
      }
      legend {
        font-size: 14px;
        font-weight: 600;
        margin-bottom: 10px;
        padding: 0;
      }
      .scale {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 6px;
      }
      .scale label {
        display: grid;
        place-items: center;
        height: 44px;
        border-radius: 12px;
        border: 1px solid var(--e360-line-strong);
        cursor: pointer;
        font-weight: 650;
        position: relative;
      }
      .scale input {
        position: absolute;
        opacity: 0;
        inset: 0;
        cursor: pointer;
      }
      .scale label:has(input:checked) {
        background: var(--e360-indigo-900);
        color: var(--e360-white);
        border-color: var(--e360-indigo-900);
      }
      .scale label:has(input:focus-visible) {
        outline: 2px solid var(--e360-violet-500);
        outline-offset: 2px;
      }
      .ends {
        display: flex;
        justify-content: space-between;
        font-size: 11.5px;
        color: var(--e360-ink-3);
        margin-top: 4px;
      }
      .done {
        display: grid;
        justify-items: center;
        gap: 10px;
        text-align: center;
        padding: 30px 0;
      }
      .done .ok {
        width: 70px;
        height: 70px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: var(--e360-white);
        background: linear-gradient(135deg, var(--e360-success), var(--e360-teal));
        animation: pop 560ms var(--e360-ease-spring) both;
      }
      @keyframes pop {
        from {
          transform: scale(0.3);
          opacity: 0;
        }
      }
      .warn {
        padding: 14px;
        border-radius: 14px;
        background: var(--e360-lavender-50);
        font-size: 14px;
        color: var(--e360-ink-2);
      }
      @media (prefers-reduced-motion: reduce) {
        .done .ok {
          animation: none;
        }
        .switch,
        .switch::after {
          transition: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.view = '';
    this.data = null;
    this._bank = '';
    this._busy = '';
    this._prefs = {digest: true, anchorDesk: false, concierge: true, failures: false, language: 'en-US'};
    this._answers = {};
    this._surveyErr = '';
    this._surveyDone = false;
    this._helpful = null;
  }

  willUpdate(changed) {
    if (changed.has('view')) {
      this._surveyDone = false;
      this._answers = {};
      this._surveyErr = '';
      this._helpful = null;
      this._prefs = {...this._prefs, failures: simulatedFailuresEnabled()};
    }
  }

  _person(p, {locate = true} = {}) {
    return html`<li class="row">
      <span class="e-avatar" style=${`--av-a:var(${p.tone[0]});--av-b:var(${p.tone[1]})`} aria-hidden="true">${p.initials}</span>
      <span class="grow">${p.name}<small>${p.title} · ${p.status}</small></span>
      ${locate && p.shareLocation
        ? html`<button class="e-btn e-btn-sm e-btn-secondary" aria-label=${i18n.getMessage('Locate {0} on the map', [p.name])} @click=${() => emit(this, 'e360:open', {type: 'person', id: p.id})}>
            ${icon({name: 'map-pin-outline', size: 'xs'})} ${i18n.getMessage('Locate')}
          </button>`
        : nothing}
      <button class="e-icon-btn" aria-label=${i18n.getMessage('View profile of {0}', [p.name])} @click=${() => emit(this, 'e360:open', {type: 'person-profile', id: p.id})}>
        ${icon({name: 'chevron-right-outline', size: 'sm'})}
      </button>
    </li>`;
  }

  async _revealBank() {
    this._busy = 'bank';
    try {
      this._bank = await revealSensitive('bank');
    } finally {
      this._busy = '';
    }
  }

  _ics(ev) {
    const d = ev.date.replace(/-/g, '');
    const [start, end] = ev.time.split('–').map(t => t.trim().replace(':', '') + '00');
    const body = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Employee 360//Demo//EN',
      'BEGIN:VEVENT',
      `UID:${ev.id}@employee360.example`,
      `DTSTART:${d}T${start}`,
      `DTEND:${d}T${end || start}`,
      `SUMMARY:${ev.title}`,
      `LOCATION:${ev.location}`,
      `DESCRIPTION:${ev.description}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([body], {type: 'text/calendar'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ev.id}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    emit(this, 'e360:toast', {message: i18n.getMessage('Calendar invite downloaded.'), tone: 'success'});
  }

  async _register(ev) {
    this._busy = 'reg';
    try {
      const res = await registerForEvent(ev.id, !ev.registered);
      emit(this, 'e360:event-registered', res);
    } catch (_e) {
      emit(this, 'e360:toast', {message: i18n.getMessage('Registration failed. Please try again.'), tone: 'error'});
    } finally {
      this._busy = '';
    }
  }

  async _submitSurvey(e) {
    e.preventDefault();
    const missing = ['q1', 'q2', 'q3'].filter(q => !this._answers[q]);
    if (missing.length) {
      this._surveyErr = i18n.getMessage('Please answer all 3 questions ({0} remaining).', [String(missing.length)]);
      this.renderRoot.querySelector(`input[name="${missing[0]}"]`)?.focus();
      return;
    }
    this._surveyErr = '';
    this._busy = 'survey';
    try {
      await submitSurvey(this._answers);
      this._surveyDone = true;
      emit(this, 'e360:toast', {message: i18n.getMessage('Thanks — your pulse response was recorded anonymously.'), tone: 'success'});
    } catch (_e) {
      this._surveyErr = i18n.getMessage('Submission failed. Please try again.');
    } finally {
      this._busy = '';
    }
  }

  _toggle(key, label, hint) {
    const on = Boolean(this._prefs[key]);
    return html`<div class="toggle">
      <span id=${`pf-${key}`}>${label}<small>${hint}</small></span>
      <button class="switch" role="switch" aria-checked=${on ? 'true' : 'false'} aria-labelledby=${`pf-${key}`} @click=${() => (this._prefs = {...this._prefs, [key]: !on})}></button>
    </div>`;
  }

  _savePrefs() {
    setSimulatedFailures(this._prefs.failures);
    emit(this, 'e360:preferences-saved', {prefs: {...this._prefs}});
    emit(this, 'e360:toast', {
      message: this._prefs.failures ? i18n.getMessage('Preferences saved. Simulated network errors are ON.') : i18n.getMessage('Preferences saved.'),
      tone: this._prefs.failures ? 'info' : 'success'
    });
    emit(this, 'e360:close-drawer');
  }

  _renderProfile() {
    const p = this.data?.profile;
    if (!p) return nothing;
    const e = p.employee;
    return html`
      <div class="hero">
        <span class="e-avatar" aria-hidden="true">${e.initials}</span>
        <div><h3>${e.name}</h3><p>${e.designation} · ${e.department}</p></div>
      </div>
      <div class="sec kv">
        <div><span>${i18n.getMessage('Employee ID')}</span><strong>${e.id}</strong></div>
        <div><span>${i18n.getMessage('Employment type')}</span><strong>${e.employeeType}</strong></div>
        <div><span>${i18n.getMessage('Manager')}</span><strong>${e.manager.name}</strong></div>
        <div><span>${i18n.getMessage('Joined')}</span><strong>${formatDate(e.joinDate)}</strong></div>
        <div><span>${i18n.getMessage('Work email')}</span><strong>${e.email}</strong></div>
        <div><span>${i18n.getMessage('Time zone')}</span><strong>${e.timezone}</strong></div>
        <div><span>${i18n.getMessage('Location')}</span><strong>${e.location.label}</strong></div>
        <div><span>${i18n.getMessage('Desk')}</span><strong>${e.location.desk}</strong></div>
      </div>
      <div class="sec">
        <h3>${i18n.getMessage('Sensitive information')}</h3>
        <ul class="list">
          <li class="row">
            ${icon({name: 'lock-outline', size: 'md'})}
            <span class="grow">${i18n.getMessage('Salary bank account')}<small>${this._bank || i18n.getMessage('Hidden — reveal requires verification')}</small></span>
            ${this._bank
              ? html`<button class="e-btn e-btn-sm e-btn-ghost" @click=${() => (this._bank = '')}>${i18n.getMessage('Hide')}</button>`
              : html`<button class="e-btn e-btn-sm e-btn-secondary" ?disabled=${this._busy === 'bank'} @click=${this._revealBank}>${this._busy === 'bank' ? i18n.getMessage('Verifying…') : i18n.getMessage('Reveal')}</button>`}
          </li>
        </ul>
      </div>
      <div class="acts">
        <button class="e-btn e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'service', id: 'info-change'})}>${i18n.getMessage('Update my details')}</button>
        <button class="e-btn e-btn-secondary" @click=${() => emit(this, 'e360:open', {type: 'service', id: 'bank-details'})}>${i18n.getMessage('Change bank details')}</button>
      </div>
    `;
  }

  _renderTeam() {
    const team = this.data?.team || [];
    return html`
      <p class="e-hint">${i18n.getMessage('Locations are shown only for colleagues who share them.')}</p>
      <ul class="list sec">${team.map(p => this._person(p))}</ul>
    `;
  }

  _renderPerson() {
    const p = this.data?.person;
    if (!p) return nothing;
    return html`
      <div class="hero">
        <span class="e-avatar" style=${`--av-a:var(${p.tone[0]});--av-b:var(${p.tone[1]})`} aria-hidden="true">${p.initials}</span>
        <div><h3>${p.name}</h3><p>${p.title}</p></div>
      </div>
      <div class="sec kv">
        <div><span>${i18n.getMessage('Department')}</span><strong>${p.department}</strong></div>
        <div><span>${i18n.getMessage('Status')}</span><strong>${p.status}</strong></div>
        <div><span>${i18n.getMessage('Email')}</span><strong>${p.email}</strong></div>
        <div><span>${i18n.getMessage('Office')}</span><strong>${i18n.getMessage('Building {0}', [p.location.building])}${p.location.floor ? ` · ${i18n.getMessage('Floor {0}', [String(p.location.floor)])}` : ''}</strong></div>
        <div class="span"><span>${i18n.getMessage('Desk')}</span><strong>${p.location.desk || i18n.getMessage('Not shared by this colleague')}</strong></div>
      </div>
      <div class="acts">
        ${p.location.desk ? html`<button class="e-btn e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'person', id: p.id})}>${icon({name: 'map-pin-outline', size: 'sm'})} ${i18n.getMessage('Show on map')}</button>` : nothing}
        <a class="e-btn e-btn-secondary" href=${`mailto:${p.email}`}>${icon({name: 'send-outline', size: 'sm'})} ${i18n.getMessage('Email {0}', [p.name.split(' ')[0]])}</a>
      </div>
    `;
  }

  _renderPreferences() {
    return html`
      ${this._toggle('digest', i18n.getMessage('Daily email digest'), i18n.getMessage('A morning summary of tasks and approvals'))}
      ${this._toggle('anchorDesk', i18n.getMessage('Auto-reserve a desk on anchor days'), i18n.getMessage('Tuesday and Wednesday near your team'))}
      ${this._toggle('concierge', i18n.getMessage('Proactive concierge tips'), i18n.getMessage('Suggestions based on deadlines and plans'))}
      <div class="toggle">
        <label for="pf-lang">${i18n.getMessage('Language & region')}<small>${i18n.getMessage('Dates and numbers follow your browser locale in this demo')}</small></label>
        <select id="pf-lang" class="e-select narrow" @change=${e => (this._prefs = {...this._prefs, language: e.target.value})}>
          ${[['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['fr-FR', 'Français'], ['de-DE', 'Deutsch'], ['ja-JP', '日本語']].map(
            ([v, l]) => html`<option value=${v} ?selected=${this._prefs.language === v}>${l}</option>`
          )}
        </select>
      </div>
      <div class="sec">
        <h3>${i18n.getMessage('Demo controls')}</h3>
        ${this._toggle('failures', i18n.getMessage('Simulate network errors'), i18n.getMessage('Make data requests fail to preview error and retry states'))}
      </div>
      <div class="acts">
        <button class="e-btn e-btn-primary" @click=${this._savePrefs}>${i18n.getMessage('Save preferences')}</button>
      </div>
    `;
  }

  _renderHelp() {
    return html`
      <ul class="list">
        <li class="row">${icon({name: 'ai-sparkle-outline', size: 'md'})}<span class="grow">${i18n.getMessage('Ask Employee 360')}<small>${i18n.getMessage('Get instant answers about leave, pay, people and places')}</small></span>
          <button class="e-btn e-btn-sm e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'ask', query: ''})}>${i18n.getMessage('Ask')}</button></li>
        <li class="row">${icon({name: 'headset-outline', size: 'md'})}<span class="grow">${i18n.getMessage('Contact the IT Service Desk')}<small>${i18n.getMessage('Report an issue or track a ticket')}</small></span>
          <button class="e-btn e-btn-sm e-btn-secondary" @click=${() => emit(this, 'e360:open', {type: 'service', id: 'report-issue'})}>${i18n.getMessage('Open')}</button></li>
        <li class="row">${icon({name: 'user-group-outline', size: 'md'})}<span class="grow">${i18n.getMessage('Contact HR')}<small>${i18n.getMessage('Ask a people-related question')}</small></span>
          <button class="e-btn e-btn-sm e-btn-secondary" @click=${() => emit(this, 'e360:open', {type: 'service', id: 'hr-inquiry'})}>${i18n.getMessage('Open')}</button></li>
      </ul>
      <div class="sec">
        <h3>${i18n.getMessage('Keyboard shortcuts')}</h3>
        <ul class="list">
          <li class="row"><kbd>/</kbd><span class="grow">${i18n.getMessage('Focus global search')}</span></li>
          <li class="row"><kbd>Esc</kbd><span class="grow">${i18n.getMessage('Close panels and menus')}</span></li>
          <li class="row"><kbd>← →</kbd><span class="grow">${i18n.getMessage('Move through the Discover carousel')}</span></li>
          <li class="row"><kbd>+ − R 0</kbd><span class="grow">${i18n.getMessage('Zoom, rotate and reset the floor map (when focused)')}</span></li>
        </ul>
      </div>
      <div class="sec warn">${i18n.getMessage('This experience runs on sample data. Requests, bookings and assistant answers are simulated and are not sent to ServiceNow.')}</div>
    `;
  }

  _renderPolicy() {
    const p = this.data?.policy;
    if (!p) return nothing;
    return html`
      <div class="meta">
        <span class="e-badge plain tone-violet">${p.category}</span>
        <span class="e-badge plain tone-neutral">${i18n.getMessage('{0} · Version {1}', [p.id, p.version])}</span>
        <span class="e-badge plain tone-neutral">${p.effective}</span>
      </div>
      <div class="sec doc">
        <h3>${i18n.getMessage('Summary')}</h3>
        <ul>${p.summary.map(s => html`<li>${s}</li>`)}</ul>
      </div>
      <div class="sec doc">
        <h3>${i18n.getMessage('Scope')}</h3>
        <p>${i18n.getMessage('Applies to all full-time and part-time employees of Northwind Labs. Local law prevails where it provides greater entitlements.')}</p>
      </div>
      <div class="sec doc">
        <h3>${i18n.getMessage('How to request')}</h3>
        <p>${i18n.getMessage('Submit a request through Employee 360 Services. Your manager and HR are notified automatically, and you can track status in My Work.')}</p>
      </div>
      <div class="sec">
        <h3>${i18n.getMessage('Was this helpful?')}</h3>
        ${this._helpful === null
          ? html`<div class="acts tight">
              <button class="e-btn e-btn-sm e-btn-secondary" @click=${() => (this._helpful = true)}>${icon({name: 'thumbs-up-outline', size: 'sm'})} ${i18n.getMessage('Yes')}</button>
              <button class="e-btn e-btn-sm e-btn-ghost" @click=${() => (this._helpful = false)}>${i18n.getMessage('Not really')}</button>
            </div>`
          : html`<p class="e-hint" role="status">${this._helpful ? i18n.getMessage('Thanks for the feedback!') : i18n.getMessage('Thanks — HR will review this article.')}</p>`}
      </div>
      <div class="acts">
        <button class="e-btn e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'service', id: 'policy-clarification'})}>${i18n.getMessage('Ask HR about this policy')}</button>
      </div>
    `;
  }

  _renderEvent() {
    const ev = this.data?.event;
    if (!ev) return nothing;
    return html`
      <div class="kv">
        <div><span>${i18n.getMessage('Date')}</span><strong>${formatDate(ev.date, 'long')}</strong></div>
        <div><span>${i18n.getMessage('Time')}</span><strong>${ev.time}</strong></div>
        <div><span>${i18n.getMessage('Where')}</span><strong>${ev.virtual ? i18n.getMessage('Virtual event') : ev.location}</strong></div>
        <div><span>${i18n.getMessage('Category')}</span><strong>${ev.category}</strong></div>
      </div>
      <p class="sec doc">${ev.description}</p>
      <div class="acts">
        <button class="e-btn ${ev.registered ? 'e-btn-secondary' : 'e-btn-primary'}" aria-pressed=${ev.registered ? 'true' : 'false'} ?disabled=${this._busy === 'reg'} @click=${() => this._register(ev)}>
          ${ev.registered ? html`${icon({name: 'check-outline', size: 'sm'})} ${i18n.getMessage('Registered · Cancel')}` : i18n.getMessage('Register')}
        </button>
        <button class="e-btn e-btn-ghost" @click=${() => this._ics(ev)}>${icon({name: 'calendar-outline', size: 'sm'})} ${i18n.getMessage('Add to calendar')}</button>
      </div>
    `;
  }

  _renderAnnouncement() {
    const a = this.data?.announcement;
    if (!a) return nothing;
    return html`
      <div class="meta"><span class="e-badge plain tone-violet">${a.tag}</span><span class="e-badge plain tone-neutral">${formatDate(a.date)}</span></div>
      <p class="sec doc">${a.summary}</p>
      <p class="doc">${i18n.getMessage('Read the full story on the company news hub. Questions? Ask Employee 360 or contact your People Partner.')}</p>
    `;
  }

  _renderOnboarding() {
    return html`
      <p class="e-hint">${i18n.getMessage('Your onboarding journey is complete — 7 of 7 steps done.')}</p>
      <div class="progress sec" role="meter" aria-label=${i18n.getMessage('Onboarding progress')} aria-valuemin="0" aria-valuemax="7" aria-valuenow="7"><i></i></div>
      <ul class="list sec">
        ${onboardingSteps().map(step => html`<li class="row"><span class="check" aria-hidden="true">${icon({name: 'check-outline', size: 'xs'})}</span><span class="grow">${step}</span><span class="e-badge tone-success">${i18n.getMessage('Done')}</span></li>`)}
      </ul>
      <div class="acts">
        <button class="e-btn e-btn-primary" @click=${() => emit(this, 'e360:open', {type: 'team'})}>${i18n.getMessage('Meet your team')}</button>
        <button class="e-btn e-btn-secondary" @click=${() => emit(this, 'e360:open', {type: 'work', id: 'TASK0018840'})}>${i18n.getMessage('View onboarding record')}</button>
      </div>
    `;
  }

  _scale(name, legend) {
    return html`<fieldset>
      <legend>${legend}</legend>
      <div class="scale">
        ${[1, 2, 3, 4, 5].map(
          n => html`<label>
            <input type="radio" name=${name} value=${n} .checked=${this._answers[name] === n} @change=${() => (this._answers = {...this._answers, [name]: n})} />
            ${n}
          </label>`
        )}
      </div>
      <div class="ends"><span>${i18n.getMessage('Strongly disagree')}</span><span>${i18n.getMessage('Strongly agree')}</span></div>
    </fieldset>`;
  }

  _renderSurvey() {
    if (this._surveyDone) {
      return html`<div class="done" role="status">
        <span class="ok" aria-hidden="true">${icon({name: 'check-outline', size: 'xl'})}</span>
        <h3>${i18n.getMessage('Thank you!')}</h3>
        <p class="e-hint">${i18n.getMessage('Results are shared in aggregate at the next Town Hall.')}</p>
      </div>`;
    }
    return html`
      <form novalidate aria-label=${i18n.getMessage('Pulse survey')} @submit=${this._submitSurvey}>
        <p class="e-hint">${i18n.getMessage('Anonymous · 3 questions · about 1 minute')}</p>
        <div class="sec">
          ${this._scale('q1', i18n.getMessage('I have the tools I need to do my best work.'))}
          ${this._scale('q2', i18n.getMessage('I feel recognised for my contributions.'))}
          ${this._scale('q3', i18n.getMessage('I would recommend Northwind Labs as a great place to work.'))}
        </div>
        <div class="e-field">
          <label class="e-label" for="sv-c">${i18n.getMessage('Anything else? (optional)')}</label>
          <textarea id="sv-c" class="e-textarea" @input=${e => (this._answers = {...this._answers, comment: e.target.value})}></textarea>
        </div>
        <p class="e-error" role="alert">${this._surveyErr}</p>
        <div class="acts">
          <button class="e-btn e-btn-primary" type="submit" ?disabled=${this._busy === 'survey'}>
            ${this._busy === 'survey' ? html`<span class="e-spinner" aria-hidden="true"></span>` : nothing} ${i18n.getMessage('Submit response')}
          </button>
        </div>
      </form>
    `;
  }

  _renderSignout() {
    return html`
      <p class="warn">${i18n.getMessage('You will be signed out of your ServiceNow session on this device.')}</p>
      <div class="acts">
        <a class="e-btn e-btn-primary" href="/logout.do">${icon({name: 'arrow-exit-right-outline', size: 'sm'})} ${i18n.getMessage('Sign out')}</a>
        <button class="e-btn e-btn-ghost" @click=${() => emit(this, 'e360:close-drawer')}>${i18n.getMessage('Stay signed in')}</button>
      </div>
    `;
  }

  render() {
    switch (this.view) {
      case 'profile':
        return this._renderProfile();
      case 'team':
        return this._renderTeam();
      case 'person-profile':
        return this._renderPerson();
      case 'preferences':
        return this._renderPreferences();
      case 'help':
        return this._renderHelp();
      case 'policy':
        return this._renderPolicy();
      case 'event':
        return this._renderEvent();
      case 'announcement':
        return this._renderAnnouncement();
      case 'onboarding':
        return this._renderOnboarding();
      case 'survey':
        return this._renderSurvey();
      case 'signout':
        return this._renderSignout();
      default:
        return nothing;
    }
  }
}
