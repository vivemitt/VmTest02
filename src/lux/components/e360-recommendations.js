import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';

function emit(el, name, detail) {
  el.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
}

/**
 * RecommendationCarousel — "Recommended For You" with rationale,
 * scroll-snap track, prev/next controls and dismiss/restore.
 *
 * @fires e360:open {type, id}
 * @fires e360:dismiss-rec {id}
 * @fires e360:restore-recs
 */
@customElement('e360-recommendations')
export default class E360Recommendations extends AIUXElement {
  static properties = {
    items: {attribute: false},
    dismissed: {attribute: false},
    loading: {type: Boolean},
    _atStart: {state: true},
    _atEnd: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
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
      .track {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(270px, 1fr);
        gap: 16px;
        overflow-x: auto;
        scroll-snap-type: x mandatory;
        scroll-behavior: smooth;
        padding: 4px 2px 14px;
        scrollbar-width: none;
        list-style: none;
        margin: 0;
      }
      .track::-webkit-scrollbar {
        display: none;
      }
      @media (min-width: 1200px) {
        .track {
          grid-auto-columns: calc((100% - 48px) / 4);
        }
      }
      .rec {
        scroll-snap-align: start;
        position: relative;
        display: grid;
        grid-template-rows: auto auto 1fr auto auto;
        gap: 10px;
        padding: 18px;
        min-height: 250px;
        border-radius: 22px;
        background: var(--e360-surface);
        border: 1px solid var(--e360-line);
        box-shadow: var(--e360-shadow-sm);
        overflow: hidden;
        transition: transform var(--e360-dur) var(--e360-ease), box-shadow var(--e360-dur) var(--e360-ease);
        animation: in 420ms var(--e360-ease) both;
      }
      .rec:hover {
        transform: translateY(-4px);
        box-shadow: var(--e360-shadow-md);
      }
      .rec::before {
        content: '';
        position: absolute;
        inset: 0 0 auto 0;
        height: 4px;
        background: linear-gradient(90deg, var(--tone), color-mix(in srgb, var(--tone) 40%, var(--e360-white)));
      }
      .violet { --tone: var(--e360-violet-500); }
      .teal { --tone: var(--e360-teal); }
      .amber { --tone: var(--e360-amber-500); }
      .pink { --tone: var(--e360-pink); }
      .blue { --tone: var(--e360-blue); }
      .indigo { --tone: var(--e360-indigo-600); }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .cat {
        font-size: 11px;
        font-weight: 650;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: color-mix(in srgb, var(--tone) 80%, var(--e360-ink));
      }
      .dismiss {
        width: 30px;
        height: 30px;
        margin: -6px -6px 0 0;
      }
      .vis {
        display: grid;
        place-items: center;
        width: 46px;
        height: 46px;
        border-radius: 15px;
        background: color-mix(in srgb, var(--tone) 14%, var(--e360-white));
        color: var(--tone);
      }
      h3 {
        font-size: 16px;
        font-weight: 650;
        letter-spacing: -0.01em;
      }
      .desc {
        font-size: 13px;
        color: var(--e360-ink-3);
        margin-top: 4px;
        line-height: 1.45;
      }
      .why {
        display: flex;
        gap: 8px;
        align-items: flex-start;
        font-size: 12px;
        line-height: 1.4;
        padding: 8px 10px;
        border-radius: 12px;
        background: var(--e360-surface-2);
        color: var(--e360-ink-2);
      }
      .why span:first-child {
        color: var(--e360-violet-500);
        flex: none;
      }
      .rec .e-btn {
        justify-self: start;
      }
      .sk {
        min-height: 250px;
        border-radius: 22px;
      }
      .empty {
        border: 1px dashed var(--e360-line-strong);
        border-radius: 22px;
      }
      @keyframes in {
        from {
          opacity: 0;
          transform: translateY(10px);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .rec {
          animation: none;
          transition: none;
        }
        .track {
          scroll-behavior: auto;
        }
      }
    `
  ];

  constructor() {
    super();
    this.items = [];
    this.dismissed = [];
    this.loading = false;
    this._atStart = true;
    this._atEnd = false;
  }

  _visible() {
    return (this.items || []).filter(r => !(this.dismissed || []).includes(r.id));
  }

  _scroll(dir) {
    const track = this.renderRoot.querySelector('.track');
    if (!track) return;
    const card = track.querySelector('.rec');
    const step = card ? card.offsetWidth + 16 : 300;
    track.scrollBy({left: dir * step, behavior: 'smooth'});
  }

  _onScroll(e) {
    const t = e.currentTarget;
    this._atStart = t.scrollLeft <= 4;
    this._atEnd = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
  }

  updated() {
    const t = this.renderRoot.querySelector('.track');
    if (t) {
      const end = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
      if (end !== this._atEnd) this._atEnd = end;
    }
  }

  render() {
    const list = this._visible();
    return html`
      <div class="head">
        <div>
          <p class="e-eyebrow">${i18n.getMessage('Personalised')}</p>
          <h2 class="e-section-title">${i18n.getMessage('Recommended For You')}</h2>
          <p class="e-section-sub">${i18n.getMessage('Based on your role, deadlines and upcoming plans.')}</p>
        </div>
        <div class="nav">
          <button class="e-icon-btn" aria-label=${i18n.getMessage('Scroll recommendations left')} ?disabled=${this._atStart} @click=${() => this._scroll(-1)}>
            ${icon({name: 'chevron-left-outline', size: 'md'})}
          </button>
          <button class="e-icon-btn" aria-label=${i18n.getMessage('Scroll recommendations right')} ?disabled=${this._atEnd} @click=${() => this._scroll(1)}>
            ${icon({name: 'chevron-right-outline', size: 'md'})}
          </button>
        </div>
      </div>
      ${this.loading
        ? html`<div class="track">${[1, 2, 3, 4].map(() => html`<div class="e-skeleton sk"></div>`)}</div>`
        : list.length
          ? html`<ul class="track" @scroll=${this._onScroll} aria-label=${i18n.getMessage('Recommendations')}>
              ${repeat(
                list,
                r => r.id,
                r => html`<li class="rec ${r.tone}">
                  <div class="top">
                    <span class="cat">${r.category}</span>
                    <button class="e-icon-btn dismiss" aria-label=${i18n.getMessage('Dismiss: {0}', [r.title])} @click=${() => emit(this, 'e360:dismiss-rec', {id: r.id})}>
                      ${icon({name: 'close-outline', size: 'sm'})}
                    </button>
                  </div>
                  <span class="vis" aria-hidden="true">${icon({name: `${r.icon}-outline`, size: 'md'})}</span>
                  <div>
                    <h3>${r.title}</h3>
                    <p class="desc">${r.description}</p>
                  </div>
                  <p class="why"><span aria-hidden="true">${icon({name: 'ai-sparkle-outline', size: 'xs'})}</span><span>${r.rationale}</span></p>
                  <button class="e-btn e-btn-secondary e-btn-sm" @click=${() => emit(this, 'e360:open', r.target)}>
                    ${r.cta} ${icon({name: 'arrow-right-outline', size: 'xs'})}
                  </button>
                </li>`
              )}
            </ul>`
          : html`<div class="e-empty empty">
              <span class="e-empty-icon">${icon({name: 'ai-sparkle-outline', size: 'lg'})}</span>
              <strong>${i18n.getMessage("You're on top of everything")}</strong>
              <span>${i18n.getMessage("We'll surface new recommendations as your plans change.")}</span>
              ${(this.dismissed || []).length
                ? html`<button class="e-btn e-btn-secondary e-btn-sm" @click=${() => emit(this, 'e360:restore-recs')}>${i18n.getMessage('Show dismissed')}</button>`
                : nothing}
            </div>`}
    `;
  }
}
