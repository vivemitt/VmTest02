import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';
import {prefersReducedMotion} from '../utils/format.js';

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

/**
 * "Everything You Need, One Place" — ServiceCategoryCard grid with subtle
 * 3D tilt. Opening a category launches the ServiceExplorer drawer.
 *
 * @fires e360:open {type: 'category'|'service', id}
 */
@customElement('e360-service-categories')
export default class E360ServiceCategories extends AIUXElement {
  static properties = {
    categories: {attribute: false},
    services: {attribute: false},
    loading: {type: Boolean}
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
      .grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
        perspective: 1200px;
      }
      .cat {
        position: relative;
        display: grid;
        grid-template-rows: auto 1fr auto;
        gap: 14px;
        padding: 20px;
        min-height: 210px;
        border-radius: 22px;
        background: var(--e360-surface);
        border: 1px solid var(--e360-line);
        box-shadow: var(--e360-shadow-sm);
        overflow: hidden;
        transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(0);
        transition: transform 380ms var(--e360-ease), box-shadow var(--e360-dur) var(--e360-ease),
          border-color var(--e360-dur) var(--e360-ease);
        isolation: isolate;
      }
      .cat:hover,
      .cat:focus-within {
        box-shadow: var(--e360-shadow-lg);
        border-color: color-mix(in srgb, var(--tone) 35%, transparent);
      }
      .cat::before {
        content: '';
        position: absolute;
        right: -60px;
        top: -60px;
        width: 200px;
        height: 200px;
        border-radius: 50%;
        background: radial-gradient(circle, color-mix(in srgb, var(--tone) 22%, transparent), transparent 70%);
        z-index: -1;
        transition: transform var(--e360-dur-slow) var(--e360-ease);
      }
      .cat:hover::before {
        transform: scale(1.3) translate(-10px, 10px);
      }
      .glare {
        position: absolute;
        inset: 0;
        z-index: -1;
        background: radial-gradient(
          400px circle at var(--gx, 50%) var(--gy, 0%),
          color-mix(in srgb, var(--tone) 10%, transparent),
          transparent 50%
        );
        opacity: 0;
        transition: opacity var(--e360-dur) var(--e360-ease);
      }
      .cat:hover .glare {
        opacity: 1;
      }
      .teal { --tone: var(--e360-teal); }
      .violet { --tone: var(--e360-violet-500); }
      .pink { --tone: var(--e360-pink); }
      .blue { --tone: var(--e360-blue); }
      .amber { --tone: var(--e360-amber-500); }
      .indigo { --tone: var(--e360-indigo-600); }
      .icon {
        width: 52px;
        height: 52px;
        border-radius: 16px;
        display: grid;
        place-items: center;
        color: var(--e360-white);
        background: linear-gradient(135deg, var(--tone), color-mix(in srgb, var(--tone) 55%, var(--e360-indigo-900)));
        box-shadow: 0 14px 26px -12px var(--tone);
        transition: transform var(--e360-dur-slow) var(--e360-ease-spring);
      }
      .cat:hover .icon {
        transform: translateY(-3px) rotate(-6deg) scale(1.05);
      }
      .open {
        appearance: none;
        border: 0;
        background: none;
        padding: 0;
        font: inherit;
        text-align: start;
        color: var(--e360-ink);
        cursor: pointer;
      }
      .open::after {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 0;
      }
      .open h3 {
        font-size: 17px;
        font-weight: 650;
        letter-spacing: -0.01em;
      }
      .open p {
        margin-top: 6px;
        font-size: 13.5px;
        color: var(--e360-ink-3);
        line-height: 1.45;
      }
      .quick {
        position: relative;
        z-index: 1;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .quick button {
        appearance: none;
        border: 1px solid var(--e360-line);
        background: var(--e360-surface-2);
        color: var(--e360-ink-2);
        font: inherit;
        font-size: 12px;
        font-weight: 550;
        padding: 5px 10px;
        border-radius: 999px;
        cursor: pointer;
        transition: all var(--e360-dur) var(--e360-ease);
      }
      .quick button:hover {
        border-color: var(--tone);
        color: var(--e360-ink);
        background: color-mix(in srgb, var(--tone) 8%, var(--e360-white));
      }
      .count {
        position: absolute;
        top: 22px;
        right: 20px;
        font-size: 12px;
        color: var(--e360-ink-3);
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .sk {
        height: 210px;
        border-radius: 22px;
      }
      @container (max-width: 900px) {
        .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @container (max-width: 560px) {
        .grid {
          grid-template-columns: 1fr;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .cat,
        .icon,
        .cat::before {
          transition: none;
          transform: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this.categories = [];
    this.services = [];
    this.loading = false;
  }

  _tilt(e) {
    if (prefersReducedMotion()) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${(x - 0.5) * 8}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
  }

  _untilt(e) {
    e.currentTarget.style.setProperty('--rx', '0deg');
    e.currentTarget.style.setProperty('--ry', '0deg');
  }

  render() {
    return html`
      <div class="head">
        <div>
          <p class="e-eyebrow">${i18n.getMessage('Employee services')}</p>
          <h2 class="e-section-title">${i18n.getMessage('Everything You Need, One Place')}</h2>
          <p class="e-section-sub">${i18n.getMessage('Request, track and resolve anything — HR, IT, pay and workplace.')}</p>
        </div>
        <button class="e-btn e-btn-secondary" @click=${() => emit(this, 'e360:open', {type: 'category', id: 'all'})}>
          ${icon({name: 'magnifying-glass-outline', size: 'sm'})} ${i18n.getMessage('Browse all services')}
        </button>
      </div>
      <div class="grid">
        ${this.loading
          ? [1, 2, 3, 4, 5, 6].map(() => html`<div class="e-skeleton sk"></div>`)
          : (this.categories || []).map(c => {
              const svc = (this.services || []).filter(s => s.category === c.id);
              const popular = svc.filter(s => s.popular).concat(svc.filter(s => !s.popular)).slice(0, 2);
              return html`
                <article class="cat ${c.tone}" @pointermove=${this._tilt} @pointerleave=${this._untilt}>
                  <span class="glare" aria-hidden="true"></span>
                  <span class="icon" aria-hidden="true">${icon({name: `${c.icon}-outline`, size: 'lg'})}</span>
                  <span class="count" aria-hidden="true">${svc.length} ${icon({name: 'arrow-right-outline', size: 'xs'})}</span>
                  <button class="open" @click=${() => emit(this, 'e360:open', {type: 'category', id: c.id})}>
                    <h3>${c.title}</h3>
                    <p>${c.description}</p>
                    <span class="sr-only">${i18n.getMessage('{0} services', [String(svc.length)])}</span>
                  </button>
                  ${popular.length
                    ? html`<div class="quick">
                        ${popular.map(
                          s => html`<button @click=${() => emit(this, 'e360:open', {type: 'service', id: s.id})}>${s.title}</button>`
                        )}
                      </div>`
                    : nothing}
                </article>
              `;
            })}
      </div>
    `;
  }
}
