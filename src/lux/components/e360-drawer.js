import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';

/**
 * ContextualDrawer — reusable side drawer (modal dialog semantics).
 * Handles focus capture/restore, a focus loop, Escape/backdrop close,
 * loading skeleton and error states. Content is slotted.
 *
 * @fires e360-drawer:close
 */
@customElement('e360-drawer')
export default class E360Drawer extends AIUXElement {
  static properties = {
    open: {type: Boolean, reflect: true},
    heading: {type: String},
    eyebrow: {type: String},
    loading: {type: Boolean},
    error: {type: String},
    size: {type: String}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: contents;
      }
      .root {
        position: fixed;
        inset: 0;
        z-index: 100;
        pointer-events: none;
      }
      .backdrop {
        position: absolute;
        inset: 0;
        background: var(--e360-scrim);
        backdrop-filter: blur(3px);
        opacity: 0;
        transition: opacity var(--e360-dur) var(--e360-ease);
      }
      .panel {
        position: absolute;
        top: 12px;
        right: 12px;
        bottom: 12px;
        width: min(500px, calc(100vw - 24px));
        display: flex;
        flex-direction: column;
        background: var(--e360-surface);
        border-radius: var(--e360-radius-lg);
        box-shadow: var(--e360-shadow-lg);
        transform: translateX(calc(100% + 24px));
        transition: transform var(--e360-dur-slow) var(--e360-ease);
        overflow: hidden;
        visibility: hidden;
      }
      .wide .panel {
        width: min(720px, calc(100vw - 24px));
      }
      .open {
        pointer-events: auto;
      }
      .open .backdrop {
        opacity: 1;
      }
      .open .panel {
        transform: none;
        visibility: visible;
      }
      header {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 22px 22px 14px;
        border-bottom: 1px solid var(--e360-line);
        background: linear-gradient(
          180deg,
          var(--e360-lavender-50),
          var(--e360-surface)
        );
      }
      .titles {
        flex: 1;
        min-width: 0;
      }
      h2 {
        font-size: 19px;
        font-weight: 650;
        letter-spacing: -0.01em;
        margin-top: 4px;
        overflow-wrap: anywhere;
      }
      .body {
        flex: 1;
        overflow: auto;
        padding: 20px 22px 28px;
        overscroll-behavior: contain;
      }
      .footer {
        padding: 14px 22px;
        border-top: 1px solid var(--e360-line);
        display: flex;
        gap: 10px;
        justify-content: flex-end;
        flex-wrap: wrap;
      }
      .footer:not(.has) {
        display: none;
      }
      .sk {
        display: grid;
        gap: 14px;
      }
      @media (max-width: 640px) {
        .panel,
        .wide .panel {
          top: auto;
          left: 8px;
          right: 8px;
          bottom: 8px;
          width: auto;
          max-height: 88vh;
          transform: translateY(calc(100% + 24px));
        }
      }
      @media (forced-colors: active) {
        .panel {
          border: 1px solid CanvasText;
        }
      }
    `
  ];

  constructor() {
    super();
    this.open = false;
    this.heading = '';
    this.eyebrow = '';
    this.loading = false;
    this.error = '';
    this.size = 'default';
    this._returnFocus = null;
    this._hasFooter = false;
    this._onKey = this._onKey.bind(this);
  }

  firstUpdated() {
    this.renderRoot.querySelectorAll('[data-sentinel]').forEach(el => el.addEventListener('focus', () => this._loopToStart()));
  }

  updated(changed) {
    if (changed.has('open')) {
      if (this.open) {
        this._returnFocus = this._deepActive();
        document.addEventListener('keydown', this._onKey);
        requestAnimationFrame(() => this.renderRoot.querySelector('.close')?.focus());
      } else if (changed.get('open')) {
        document.removeEventListener('keydown', this._onKey);
        const target = this._returnFocus;
        this._returnFocus = null;
        if (target && typeof target.focus === 'function') setTimeout(() => target.focus(), 50);
      }
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('keydown', this._onKey);
  }

  _deepActive() {
    let el = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    return el;
  }

  _onKey(e) {
    if (e.key === 'Escape' && this.open) {
      e.stopPropagation();
      this._close();
    }
  }

  _close() {
    this.dispatchEvent(new CustomEvent('e360-drawer:close', {bubbles: true, composed: true}));
  }

  _loopToStart() {
    this.renderRoot.querySelector('.close')?.focus();
  }

  _onFooterSlot(e) {
    this._hasFooter = e.target.assignedElements().length > 0;
    this.requestUpdate();
  }

  render() {
    return html`
      <div
        class=${classMap({root: true, open: this.open, wide: this.size === 'wide'})}
        ?inert=${!this.open}
        aria-hidden=${this.open ? 'false' : 'true'}
      >
        <div class="backdrop" role="presentation" @click=${this._close}></div>
        <section
          class="panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-title"
          aria-busy=${this.loading ? 'true' : 'false'}
        >
          <span tabindex="0" data-sentinel></span>
          <header>
            <div class="titles">
              ${this.eyebrow ? html`<p class="e-eyebrow">${this.eyebrow}</p>` : nothing}
              <h2 id="drawer-title">${this.heading}</h2>
            </div>
            <button
              class="e-icon-btn close"
              aria-label=${i18n.getMessage('Close panel')}
              @click=${this._close}
            >
              ${icon({name: 'close-outline', size: 'md'})}
            </button>
          </header>
          <div class="body">
            ${this.loading
              ? html`<div class="sk" role="status" aria-label=${i18n.getMessage('Loading')}>
                  ${[72, 44, 96, 60, 120].map(h => html`<div class="e-skeleton" style=${`height:${h}px`}></div>`)}
                </div>`
              : this.error
                ? html`<div class="e-alert" role="alert">
                    ${icon({name: 'triangle-exclamation-outline', size: 'sm'})}
                    <span class="e-text-break">${this.error}</span>
                  </div>`
                : html`<slot></slot>`}
          </div>
          <div class=${classMap({footer: true, has: this._hasFooter && !this.loading})}>
            <slot name="footer" @slotchange=${this._onFooterSlot}></slot>
          </div>
          <span tabindex="0" data-sentinel></span>
        </section>
      </div>
    `;
  }
}
