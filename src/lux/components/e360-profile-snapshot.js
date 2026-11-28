import {html, css, svg, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {formatDate} from '../utils/format.js';
import {revealSensitive} from '../services/employee-service.js';

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

const R = 34;
const C = 2 * Math.PI * R;

/**
 * EmployeeProfile — profile card plus snapshot tiles (leave, learning,
 * milestones, goals, benefits) with animated progress rings. Sensitive
 * values stay masked until explicitly revealed.
 *
 * @fires e360:open {type, id}
 */
@customElement('e360-profile-snapshot')
export default class E360ProfileSnapshot extends AIUXElement {
  static properties = {
    profile: {attribute: false},
    loading: {type: Boolean},
    _shown: {state: true},
    _empNo: {state: true},
    _revealing: {state: true}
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
        margin-bottom: 16px;
      }
      .layout {
        display: grid;
        grid-template-columns: minmax(280px, 340px) minmax(0, 1fr);
        gap: 16px;
      }
      .card {
        position: relative;
        overflow: hidden;
        padding: 22px;
        display: grid;
        gap: 16px;
        align-content: start;
      }
      .card::before {
        content: '';
        position: absolute;
        inset: 0 0 auto 0;
        height: 96px;
        background: radial-gradient(120% 140% at 100% 0%, var(--e360-purple-400), transparent 60%),
          linear-gradient(135deg, var(--e360-indigo-800), var(--e360-violet-500));
      }
      .who {
        position: relative;
        display: grid;
        gap: 6px;
        padding-top: 38px;
      }
      .avatar {
        width: 84px;
        height: 84px;
        font-size: 28px;
        border: 4px solid var(--e360-surface);
        box-shadow: var(--e360-shadow-md);
      }
      .who h3 {
        font-size: 20px;
        font-weight: 700;
        letter-spacing: -0.02em;
        margin-top: 6px;
      }
      .who p {
        font-size: 13.5px;
        color: var(--e360-ink-3);
      }
      dl {
        margin: 0;
        display: grid;
        gap: 10px;
      }
      dl div {
        display: grid;
        grid-template-columns: 22px 1fr;
        gap: 2px 10px;
        align-items: center;
        color: var(--e360-ink-3);
      }
      dt {
        font-size: 11.5px;
        grid-column: 2;
      }
      dd {
        margin: 0;
        grid-column: 2;
        font-size: 13.5px;
        color: var(--e360-ink);
        font-weight: 550;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      dl .ic {
        grid-row: 1 / span 2;
        color: var(--e360-violet-500);
      }
      .mask {
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.06em;
      }
      .link {
        appearance: none;
        border: 0;
        background: none;
        padding: 0;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        color: var(--e360-violet-500);
        cursor: pointer;
      }
      .acts {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .tiles {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
      }
      .tile {
        padding: 18px;
        display: grid;
        gap: 12px;
        align-content: start;
        transition: transform var(--e360-dur) var(--e360-ease), box-shadow var(--e360-dur) var(--e360-ease);
      }
      .tile:hover {
        transform: translateY(-3px);
        box-shadow: var(--e360-shadow-md);
      }
      .tile h4 {
        margin: 0;
        font-size: 13px;
        font-weight: 650;
        color: var(--e360-ink-2);
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .ringrow {
        display: flex;
        gap: 14px;
        align-items: center;
      }
      .ring {
        position: relative;
        width: 84px;
        height: 84px;
        flex: none;
      }
      .ring svg {
        transform: rotate(-90deg);
      }
      .ring .bg {
        fill: none;
        stroke: var(--e360-lavender-100);
        stroke-width: 9;
      }
      .ring .fg {
        fill: none;
        stroke-width: 9;
        stroke-linecap: round;
        transition: stroke-dashoffset 1400ms var(--e360-ease);
      }
      .ring .val {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        font-weight: 700;
        font-size: 18px;
        letter-spacing: -0.02em;
      }
      .ringrow p {
        font-size: 12.5px;
        color: var(--e360-ink-3);
      }
      .ringrow strong {
        display: block;
        font-size: 14px;
        color: var(--e360-ink);
      }
      .mini {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 8px;
      }
      .mini li {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
      }
      .mini .ico {
        flex: none;
        width: 32px;
        height: 32px;
        border-radius: 10px;
        display: grid;
        place-items: center;
        background: var(--e360-lavender-50);
        color: var(--e360-violet-500);
      }
      .mini small {
        display: block;
        font-size: 11.5px;
        color: var(--e360-ink-3);
      }
      .goal {
        display: grid;
        gap: 4px;
        font-size: 12.5px;
      }
      .gbar {
        height: 6px;
        border-radius: 6px;
        background: var(--e360-lavender-100);
        overflow: hidden;
      }
      .gbar i {
        display: block;
        height: 100%;
        width: 0;
        border-radius: inherit;
        background: linear-gradient(90deg, var(--e360-indigo-600), var(--e360-purple-400));
        transition: width 1200ms var(--e360-ease);
      }
      .gbar i.risk {
        background: var(--e360-amber-500);
      }
      .shown .gbar i {
        width: var(--w);
      }
      .span2 {
        grid-column: span 2;
      }
      .plans {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .plan {
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--e360-surface-2);
        border: 1px solid var(--e360-line);
        font-size: 12.5px;
      }
      .plan small {
        display: block;
        font-size: 11px;
        color: var(--e360-ink-3);
        text-transform: uppercase;
        letter-spacing: 0.05em;
        font-weight: 600;
      }
      .sk {
        height: 160px;
        border-radius: 20px;
      }
      @container (max-width: 1000px) {
        .layout {
          grid-template-columns: 1fr;
        }
      }
      @container (max-width: 720px) {
        .tiles {
          grid-template-columns: 1fr;
        }
        .span2 {
          grid-column: auto;
        }
        .plans {
          grid-template-columns: 1fr;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .ring .fg,
        .gbar i,
        .tile {
          transition: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.profile = null;
    this.loading = false;
    this._shown = false;
    this._empNo = '';
    this._revealing = false;
  }

  firstUpdated() {
    this._io = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        this._shown = true;
        this._io.disconnect();
      }
    });
    this._io.observe(this.renderRoot.querySelector('.layout'));
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._io?.disconnect();
  }

  async _revealEmp() {
    if (this._empNo) {
      this._empNo = '';
      return;
    }
    this._revealing = true;
    try {
      this._empNo = await revealSensitive('employeeNumber');
    } finally {
      this._revealing = false;
    }
  }

  _ring(gid, fraction, label, labelText) {
    const offset = this._shown ? C * (1 - fraction) : C;
    return html`<div class="ring" role="img" aria-label=${labelText}>
      <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
        <defs>
          <linearGradient id=${gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--e360-indigo-600)"></stop>
            <stop offset="100%" stop-color="var(--e360-purple-400)"></stop>
          </linearGradient>
        </defs>
        ${svg`<circle class="bg" cx="42" cy="42" r=${R}></circle>
          <circle class="fg" cx="42" cy="42" r=${R} stroke=${`url(#${gid})`} stroke-dasharray=${C} stroke-dashoffset=${offset}></circle>`}
      </svg>
      <span class="val" aria-hidden="true">${label}</span>
    </div>`;
  }

  render() {
    const p = this.profile;
    const head = html`<div class="head">
      <p class="e-eyebrow">${i18n.getMessage('Employee snapshot')}</p>
      <h2 class="e-section-title">${i18n.getMessage('You at a glance')}</h2>
    </div>`;
    if (this.loading || !p) {
      return html`${head}<div class="layout"><div class="e-skeleton sk"></div><div class="tiles">${[1, 2, 3].map(() => html`<div class="e-skeleton sk"></div>`)}</div></div>`;
    }
    const e = p.employee;
    const years = e.tenureYears;
    return html`
      ${head}
      <div class=${classMap({layout: true, shown: this._shown})}>
        <article class="e-card card" aria-label=${i18n.getMessage('Profile card')}>
          <div class="who">
            <span class="e-avatar avatar" aria-hidden="true">${e.initials}</span>
            <h3>${e.name}</h3>
            <p>${e.designation} · ${e.department}</p>
          </div>
          <dl>
            <div><span class="ic" aria-hidden="true">${icon({name: 'user-outline', size: 'sm'})}</span><dt>${i18n.getMessage('Manager')}</dt><dd>${e.manager.name}</dd></div>
            <div><span class="ic" aria-hidden="true">${icon({name: 'map-pin-outline', size: 'sm'})}</span><dt>${i18n.getMessage('Location')}</dt><dd>${e.location.label} · ${e.location.desk}</dd></div>
            <div><span class="ic" aria-hidden="true">${icon({name: 'calendar-outline', size: 'sm'})}</span><dt>${i18n.getMessage('Joined')}</dt><dd>${formatDate(e.joinDate)} · ${i18n.getMessage('{0} yrs', [String(years)])}</dd></div>
            <div>
              <span class="ic" aria-hidden="true">${icon({name: 'id-outline', size: 'sm'})}</span>
              <dt>${i18n.getMessage('Employee number')}</dt>
              <dd>
                <span class="mask">${this._empNo || '•••••28'}</span>
                <button class="link" ?disabled=${this._revealing} @click=${this._revealEmp} aria-label=${this._empNo ? i18n.getMessage('Hide employee number') : i18n.getMessage('Show employee number')}>
                  ${this._revealing ? i18n.getMessage('Verifying…') : this._empNo ? i18n.getMessage('Hide') : i18n.getMessage('Show')}
                </button>
              </dd>
            </div>
          </dl>
          <div class="acts">
            <button class="e-btn e-btn-primary e-btn-sm" @click=${() => emit(this, 'e360:open', {type: 'profile'})}>${i18n.getMessage('View profile')}</button>
            <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => emit(this, 'e360:open', {type: 'team'})}>${i18n.getMessage('My team')}</button>
          </div>
        </article>

        <div class="tiles">
          <section class="e-card tile">
            <h4>${i18n.getMessage('Leave balance')} <button class="link" @click=${() => emit(this, 'e360:open', {type: 'service', id: 'apply-leave'})}>${i18n.getMessage('Apply')}</button></h4>
            <div class="ringrow">
              ${this._ring('g-leave', p.leave.available / p.leave.totalAnnual, String(p.leave.available), i18n.getMessage('{0} of {1} leave days available', [String(p.leave.available), String(p.leave.totalAnnual)]))}
              <p><strong>${i18n.getMessage('{0} days available', [String(p.leave.available)])}</strong>${i18n.getMessage('Next: {0} · {1}', [p.leave.upcoming.label, formatDate(p.leave.upcoming.date, 'short')])}</p>
            </div>
          </section>
          <section class="e-card tile">
            <h4>${i18n.getMessage('Learning progress')} <button class="link" @click=${() => emit(this, 'e360:open', {type: 'service', id: 'learning-catalog'})}>${i18n.getMessage('Open')}</button></h4>
            <div class="ringrow">
              ${this._ring('g-learn', p.learning.progress / 100, `${p.learning.progress}%`, i18n.getMessage('Learning plan {0}% complete', [String(p.learning.progress)]))}
              <p><strong>${i18n.getMessage('{0} hours this quarter', [String(p.learning.hoursThisQuarter)])}</strong>${i18n.getMessage('{0} courses in progress', [String(p.learning.inProgress.length)])}</p>
            </div>
          </section>
          <section class="e-card tile">
            <h4>${i18n.getMessage('Upcoming milestones')}</h4>
            <ul class="mini">
              ${p.milestones.map(
                m => html`<li><span class="ico" aria-hidden="true">${icon({name: `${m.icon}-outline`, size: 'sm'})}</span>
                  <span>${m.label}<small>${formatDate(m.date)} · ${i18n.getMessage('in {0} days', [String(m.inDays)])}</small></span></li>`
              )}
            </ul>
          </section>
          <section class="e-card tile span2">
            <h4>
              ${i18n.getMessage('Performance goals · {0} of {1} on track', [String(p.goals.onTrack), String(p.goals.total)])}
              <button class="link" @click=${() => emit(this, 'e360:open', {type: 'work', id: 'TASK0019284'})}>${i18n.getMessage('Update')}</button>
            </h4>
            ${p.goals.items.map(
              g => html`<div class="goal">
                <span>${g.title}</span>
                <span class="gbar" role="meter" aria-label=${g.title} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${g.progress}>
                  <i class=${classMap({risk: g.status === 'at-risk'})} style=${`--w:${g.progress}%`}></i>
                </span>
              </div>`
            )}
          </section>
          <section class="e-card tile">
            <h4>${i18n.getMessage('Benefits')} <span class="e-badge tone-warning">${i18n.getMessage('Closes in {0} days', [String(p.benefits.enrollmentWindowCloses)])}</span></h4>
            <div class="plans">
              ${p.benefits.plans.slice(0, 2).map(pl => html`<div class="plan"><small>${pl.kind}</small>${pl.name}</div>`)}
            </div>
            <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => emit(this, 'e360:open', {type: 'service', id: 'benefits-enrollment'})}>${i18n.getMessage('Review benefits')}</button>
          </section>
        </div>
      </div>
      ${nothing}
    `;
  }
}
