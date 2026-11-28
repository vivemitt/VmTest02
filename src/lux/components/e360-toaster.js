import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {tokens, ui} from '../styles/tokens.js';

/**
 * Toast stack with a polite live region. Call `show({message, tone, action})`.
 * tone: success | info | error. Optional action: {label, handler}.
 */
@customElement('e360-toaster')
export default class E360Toaster extends AIUXElement {
  static properties = {
    _toasts: {state: true}
  };

  static styles = [
    tokens,
    ui,
    css`
      :host {
        position: fixed;
        left: 50%;
        bottom: 24px;
        transform: translateX(-50%);
        z-index: 120;
        display: grid;
        gap: 10px;
        justify-items: center;
        pointer-events: none;
        width: min(460px, calc(100vw - 32px));
      }
      .toast {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        padding: 12px 12px 12px 14px;
        border-radius: var(--e360-radius);
        background: var(--e360-indigo-950);
        color: var(--e360-white);
        box-shadow: var(--e360-shadow-lg);
        font-size: 13.5px;
        animation: rise var(--e360-dur-slow) var(--e360-ease-spring) both;
      }
      .mark {
        flex: none;
        display: grid;
        place-items: center;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: var(--e360-success);
        animation: pop 520ms var(--e360-ease-spring) 120ms both;
      }
      .info .mark {
        background: var(--e360-violet-500);
      }
      .error .mark {
        background: var(--e360-danger);
      }
      .msg {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .act {
        background: var(--e360-white-16);
        color: var(--e360-white);
      }
      .x {
        color: var(--e360-white-70);
        width: 30px;
        height: 30px;
      }
      .x:hover {
        background: var(--e360-white-16);
        color: var(--e360-white);
      }
      @keyframes rise {
        from {
          opacity: 0;
          transform: translateY(16px) scale(0.96);
        }
      }
      @keyframes pop {
        from {
          transform: scale(0.2);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .toast,
        .mark {
          animation: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this._toasts = [];
    this._n = 0;
  }

  show({message, tone = 'success', action = null, duration = 4800}) {
    this._n += 1;
    const id = this._n;
    this._toasts = [...this._toasts.slice(-2), {id, message, tone, action}];
    setTimeout(() => this._dismiss(id), duration);
  }

  _dismiss(id) {
    this._toasts = this._toasts.filter(t => t.id !== id);
  }

  render() {
    return html`
      <div role="status" aria-live="polite" class="sr-only">
        ${this._toasts.length ? this._toasts[this._toasts.length - 1].message : ''}
      </div>
      ${repeat(
        this._toasts,
        t => t.id,
        t => html`
          <div class="toast ${t.tone}">
            <span class="mark" aria-hidden="true">
              ${icon({name: t.tone === 'error' ? 'triangle-exclamation-outline' : t.tone === 'info' ? 'ai-sparkle-outline' : 'check-outline', size: 'sm'})}
            </span>
            <span class="msg">${t.message}</span>
            ${t.action
              ? html`<button
                  class="e-btn e-btn-sm act"
                  @click=${() => {
                    t.action.handler();
                    this._dismiss(t.id);
                  }}
                >
                  ${t.action.label}
                </button>`
              : ''}
            <button class="e-icon-btn x" aria-label=${i18n.getMessage('Dismiss notification')} @click=${() => this._dismiss(t.id)}>
              ${icon({name: 'close-outline', size: 'sm'})}
            </button>
          </div>
        `
      )}
    `;
  }
}
