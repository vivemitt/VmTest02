import {html, css, nothing, isServer} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {setDocumentTitle} from '../../utils/document-title.js';
import {todayLong, prefersReducedMotion} from '../../utils/format.js';
import {typeLabel} from '../../utils/labels.js';
import {tokens, ui} from '../../styles/tokens.js';
import {DATA_SOURCE} from '../../services/service-config.js';
import {
  completeTask,
  decideApproval,
  getHomeFeed,
  getNotifications,
  getPerson,
  getPolicy,
  getProfile,
  getServiceCatalog,
  getWorkItemDetail,
  getWorkItems,
  listPeople,
  provideInfo
} from '../../services/employee-service.js';
import {getWorkplace} from '../../services/workplace-service.js';
import '../../components/e360-global-header.js';
import '../../components/e360-welcome-hero.js';
import '../../components/e360-experience-carousel.js';
import '../../components/e360-my-work.js';
import '../../components/e360-work-detail.js';
import '../../components/e360-service-categories.js';
import '../../components/e360-service-explorer.js';
import '../../components/e360-indoor-map.js';
import '../../components/e360-concierge.js';
import '../../components/e360-recommendations.js';
import '../../components/e360-life-at-work.js';
import '../../components/e360-profile-snapshot.js';
import '../../components/e360-drawer.js';
import '../../components/e360-drawer-views.js';
import '../../components/e360-toaster.js';

const {title, global} = decorators;

const SECTIONS = ['home', 'my-work', 'services', 'workplace', 'explore'];
const SECTION_ANCHOR = {home: 'sec-home', 'my-work': 'sec-my-work', services: 'sec-services', workplace: 'sec-workplace', explore: 'sec-explore'};

function settled(r) {
  return r.status === 'fulfilled' ? {value: r.value, error: ''} : {value: null, error: 'failed'};
}

/**
 * Employee 360 — single-page digital workplace.
 *
 * The page is the orchestrator: it loads every data domain in the loader
 * (Promise.allSettled so one failing domain never blanks the page), owns
 * the shared state (work items, notifications, events…), and routes the
 * `e360:*` events that components emit to drawers, the map, the concierge
 * and the service layer.
 */
@customElement('x-labgj-employee-3-home-page')
@title('Employee 360')
@global(false)
export default class HomePage extends AIUXElement {
  static properties = {
    _profile: {state: true},
    _feed: {state: true},
    _work: {state: true},
    _catalog: {state: true},
    _workplace: {state: true},
    _notifications: {state: true},
    _events: {state: true},
    _communities: {state: true},
    _recognitions: {state: true},
    _dismissed: {state: true},
    _errors: {state: true},
    _loading: {state: true},
    _drawer: {state: true},
    _busy: {state: true},
    _mapFocus: {state: true},
    _active: {state: true},
    _greeting: {state: true},
    _dateLabel: {state: true},
    _ready: {state: true}
  };

  static async loader() {
    const [profile, feed, work, catalog, workplace, notifications] = await Promise.allSettled([
      getProfile(),
      getHomeFeed(),
      getWorkItems(),
      getServiceCatalog(),
      getWorkplace(),
      getNotifications()
    ]);
    return {
      profile: settled(profile),
      feed: settled(feed),
      work: settled(work),
      catalog: settled(catalog),
      workplace: settled(workplace),
      notifications: settled(notifications)
    };
  }

  static styles = [
    tokens,
    ui,
    css`
      :host {
        display: block;
        min-height: 100%;
        container-type: inline-size;
        background: var(--e360-bg);
      }
      .app {
        position: relative;
        min-height: 100%;
        isolation: isolate;
      }
      .backdrop {
        position: absolute;
        inset: 0;
        z-index: -1;
        overflow: hidden;
        pointer-events: none;
      }
      .backdrop i {
        position: absolute;
        border-radius: 50%;
        filter: blur(80px);
        opacity: 0.45;
      }
      .backdrop .b1 {
        width: 520px;
        height: 520px;
        left: -160px;
        top: 520px;
        background: var(--e360-lavender-200);
      }
      .backdrop .b2 {
        width: 460px;
        height: 460px;
        right: -120px;
        top: 1500px;
        background: var(--e360-amber-100);
      }
      .backdrop .b3 {
        width: 600px;
        height: 600px;
        left: 30%;
        top: 2700px;
        background: var(--e360-lavender-100);
      }
      .skip {
        position: absolute;
        left: 12px;
        top: -60px;
        z-index: 200;
        padding: 10px 16px;
        border-radius: 12px;
        background: var(--e360-indigo-900);
        color: var(--e360-white);
        font-weight: 600;
        text-decoration: none;
      }
      .skip:focus {
        top: 12px;
      }
      main {
        max-width: 1360px;
        margin: 0 auto;
        padding: clamp(14px, 2.4vw, 28px) clamp(14px, 3vw, 32px) 120px;
        display: grid;
        gap: clamp(36px, 5vw, 64px);
      }
      main:focus {
        outline: none;
      }
      section.anchor {
        scroll-margin-top: 84px;
      }
      .ready .reveal {
        transition: opacity 800ms var(--e360-ease), transform 800ms var(--e360-ease);
      }
      .ready .reveal:not(.in) {
        opacity: 0;
        transform: translateY(26px);
      }
      .alert-bar {
        margin-bottom: -24px;
      }
      footer {
        max-width: 1360px;
        margin: 0 auto;
        padding: 0 32px 40px;
        font-size: 12px;
        color: var(--e360-ink-3);
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
        justify-content: space-between;
      }
      @media (prefers-reduced-motion: reduce) {
        .ready .reveal,
        .ready .reveal:not(.in) {
          transition: none;
          opacity: 1;
          transform: none;
        }
      }
    `
  ];

  constructor() {
    super();
    this._profile = null;
    this._feed = null;
    this._work = [];
    this._catalog = null;
    this._workplace = null;
    this._notifications = [];
    this._events = [];
    this._communities = [];
    this._recognitions = [];
    this._dismissed = [];
    this._errors = {};
    this._loading = {};
    this._drawer = null;
    this._busy = '';
    this._mapFocus = null;
    this._active = 'home';
    this._greeting = '';
    this._dateLabel = '';
    this._ready = false;
    this._hydrated = false;
    this._nonce = 0;
    this._people = listPeople();
  }

  connectedCallback() {
    super.connectedCallback();
    if (!isServer) {
      const h = new Date().getHours();
      this._greeting = h < 12 ? i18n.getMessage('Good morning') : h < 18 ? i18n.getMessage('Good afternoon') : i18n.getMessage('Good evening');
      this._dateLabel = todayLong();
    }
  }

  willUpdate() {
    if (!this._hydrated && this.loaderData) {
      this._hydrated = true;
      const d = this.loaderData;
      this._profile = d.profile?.value;
      this._feed = d.feed?.value;
      this._work = d.work?.value || [];
      this._catalog = d.catalog?.value;
      this._workplace = d.workplace?.value;
      this._notifications = d.notifications?.value || [];
      this._events = this._feed?.events || [];
      this._communities = this._feed?.communities || [];
      this._recognitions = this._feed?.recognitions || [];
      this._errors = {
        profile: d.profile?.error,
        feed: d.feed?.error,
        work: d.work?.error,
        catalog: d.catalog?.error,
        workplace: d.workplace?.error
      };
    }
  }

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Employee 360'));
    if (!this._hydrated) this._reloadAll();
    this._setupObservers();
    requestAnimationFrame(() => (this._ready = !prefersReducedMotion()));
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._sectionIo?.disconnect();
    this._revealIo?.disconnect();
  }

  _setupObservers() {
    this._sectionIo = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) this._active = visible[0].target.dataset.section;
      },
      {rootMargin: '-30% 0px -60% 0px'}
    );
    this._revealIo = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            this._revealIo.unobserve(e.target);
          }
        });
      },
      {rootMargin: '0px 0px -8% 0px'}
    );
    this.renderRoot.querySelectorAll('[data-section]').forEach(el => this._sectionIo.observe(el));
    this.renderRoot.querySelectorAll('.reveal').forEach(el => this._revealIo.observe(el));
  }

  /* ---------- Data ---------- */

  async _reloadAll() {
    await Promise.all(['profile', 'feed', 'work', 'catalog', 'workplace'].map(s => this._reload(s)));
  }

  async _reload(section) {
    const loaders = {
      profile: getProfile,
      feed: getHomeFeed,
      work: getWorkItems,
      catalog: getServiceCatalog,
      workplace: getWorkplace
    };
    this._loading = {...this._loading, [section]: true};
    this._errors = {...this._errors, [section]: ''};
    try {
      const value = await loaders[section]();
      if (section === 'profile') this._profile = value;
      if (section === 'feed') {
        this._feed = value;
        this._events = value.events;
        this._communities = value.communities;
        this._recognitions = value.recognitions;
      }
      if (section === 'work') this._work = value;
      if (section === 'catalog') this._catalog = value;
      if (section === 'workplace') this._workplace = value;
    } catch (_e) {
      this._errors = {...this._errors, [section]: 'failed'};
      this._toast(i18n.getMessage('Some data could not be loaded. Use Retry to try again.'), 'error');
    } finally {
      this._loading = {...this._loading, [section]: false};
    }
  }

  _toast(message, tone = 'success', action = null) {
    this.renderRoot.querySelector('e360-toaster')?.show({message, tone, action});
  }

  _notify(n) {
    this._notifications = [{id: `n-${Date.now()}`, minutesAgo: 0, unread: true, ...n}, ...this._notifications];
  }

  /* ---------- Navigation ---------- */

  _scrollTo(section) {
    const el = this.renderRoot.getElementById(SECTION_ANCHOR[section] || section);
    if (!el) return;
    el.scrollIntoView({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'});
    this._active = SECTIONS.includes(section) ? section : this._active;
    el.focus?.({preventScroll: true});
  }

  _focusMap(focus) {
    this._drawer = null;
    this._nonce += 1;
    this._mapFocus = {...focus, nonce: this._nonce};
    this._scrollTo('workplace');
  }

  _openDrawer(cfg) {
    this._drawer = {loading: false, error: '', data: null, size: 'default', ...cfg};
  }

  async _loadDrawer(cfg, fetcher) {
    this._openDrawer({...cfg, loading: true});
    const token = Symbol('drawer');
    this._drawerToken = token;
    try {
      const data = await fetcher();
      if (this._drawerToken === token && this._drawer) this._drawer = {...this._drawer, loading: false, data};
    } catch (_e) {
      if (this._drawerToken === token && this._drawer) {
        this._drawer = {...this._drawer, loading: false, error: i18n.getMessage("We couldn't load this record. Close the panel and try again.")};
      }
    }
  }

  _open(target) {
    if (!target) return;
    const t = target.type;
    switch (t) {
      case 'work': {
        const item = this._work.find(w => w.id === target.id);
        this._loadDrawer(
          {type: 'work', heading: item?.title || target.id, eyebrow: item ? `${typeLabel(item.type)} · ${item.id}` : target.id},
          async () => ({item: await getWorkItemDetail(target.id)})
        );
        break;
      }
      case 'service':
      case 'category': {
        const svc = t === 'service' ? (this._catalog?.services || []).find(s => s.id === target.id) : null;
        if (svc?.kind === 'map') {
          this._focusMap({type: 'map-intent', intent: svc.mapIntent});
          break;
        }
        this._openDrawer({
          type: 'services',
          heading: i18n.getMessage('Service explorer'),
          eyebrow: i18n.getMessage('Everything you need, one place'),
          data: t === 'service' ? {serviceId: target.id, categoryId: 'all'} : {categoryId: target.id, serviceId: ''},
          size: 'wide'
        });
        break;
      }
      case 'place':
      case 'route':
      case 'person':
        this._focusMap({type: t, id: target.id, book: target.book});
        break;
      case 'map-intent':
        this._focusMap({type: 'map-intent', intent: target.intent});
        break;
      case 'person-profile':
        this._loadDrawer({type: 'view', view: 'person-profile', heading: i18n.getMessage('Colleague'), eyebrow: i18n.getMessage('People directory')}, async () => ({
          person: await getPerson(target.id)
        }));
        break;
      case 'policy':
        this._loadDrawer({type: 'view', view: 'policy', heading: i18n.getMessage('Policy'), eyebrow: i18n.getMessage('Knowledge')}, async () => {
          const policy = await getPolicy(target.id);
          if (this._drawer) this._drawer = {...this._drawer, heading: policy.title};
          return {policy};
        });
        break;
      case 'event': {
        const ev = this._events.find(e => e.id === target.id);
        this._openDrawer({type: 'view', view: 'event', heading: ev?.title || '', eyebrow: i18n.getMessage('Event'), data: {eventId: target.id}});
        break;
      }
      case 'announcement': {
        const a = (this._feed?.announcements || []).find(x => x.id === target.id);
        this._openDrawer({type: 'view', view: 'announcement', heading: a?.title || '', eyebrow: i18n.getMessage('Announcement'), data: {announcement: a}});
        break;
      }
      case 'ask':
        this._drawer = null;
        this.renderRoot.querySelector('e360-concierge')?.openPanel({query: target.query || ''});
        break;
      case 'section':
        this._drawer = null;
        this._scrollTo(target.id);
        break;
      case 'profile':
        this._openDrawer({type: 'view', view: 'profile', heading: i18n.getMessage('My Profile'), eyebrow: this._profile?.employee?.department || ''});
        break;
      case 'team':
        this._openDrawer({type: 'view', view: 'team', heading: i18n.getMessage('My Team'), eyebrow: this._profile?.employee?.department || ''});
        break;
      case 'preferences':
        this._openDrawer({type: 'view', view: 'preferences', heading: i18n.getMessage('My Preferences'), eyebrow: i18n.getMessage('Settings')});
        break;
      case 'help':
        this._openDrawer({type: 'view', view: 'help', heading: i18n.getMessage('Help & support'), eyebrow: i18n.getMessage('Employee 360')});
        break;
      case 'onboarding':
        this._openDrawer({type: 'view', view: 'onboarding', heading: i18n.getMessage('Welcome Aboard'), eyebrow: i18n.getMessage('Onboarding journey')});
        break;
      case 'survey':
        this._openDrawer({type: 'view', view: 'survey', heading: i18n.getMessage('Quarterly pulse survey'), eyebrow: i18n.getMessage('Engagement')});
        break;
      case 'signout':
        this._openDrawer({type: 'view', view: 'signout', heading: i18n.getMessage('Sign out?'), eyebrow: i18n.getMessage('Account')});
        break;
      default:
        break;
    }
  }

  /* ---------- Event handlers ---------- */

  _onOpen = e => this._open(e.detail);

  _onNavigate = e => {
    this._drawer = null;
    this._scrollTo(e.detail.section);
  };

  _onAsk = e => {
    this._drawer = null;
    this.renderRoot.querySelector('e360-concierge')?.openPanel({query: e.detail.query || ''});
  };

  _replaceWork(item) {
    this._work = this._work.map(w => (w.id === item.id ? item : w));
    if (this._drawer?.type === 'work') this._drawer = {...this._drawer, data: {item}};
    this._notifications = this._notifications.map(n => (n.target?.id === item.id ? {...n, unread: false} : n));
  }

  _onWorkAction = async e => {
    const {id, kind, payload} = e.detail;
    this._busy = kind;
    try {
      if (kind === 'complete') {
        const item = await completeTask(id, payload.comment || '');
        this._replaceWork(item);
        this._toast(i18n.getMessage('"{0}" completed.', [item.title]));
      } else if (kind === 'approve' || kind === 'reject') {
        const item = await decideApproval(id, kind === 'approve' ? 'approved' : 'rejected', payload.comment || '');
        this._replaceWork(item);
        this._toast(kind === 'approve' ? i18n.getMessage('Approved. {0} has been notified.', [item.requester]) : i18n.getMessage('Rejected. {0} has been notified.', [item.requester]));
      } else if (kind === 'provide-info') {
        const item = await provideInfo(id, payload.comment);
        this._replaceWork(item);
        this._toast(i18n.getMessage('Information sent. The request is moving again.'));
      } else if (kind === 'nudge') {
        const item = this._work.find(w => w.id === id);
        this._toast(i18n.getMessage('Update requested from {0}.', [item?.owner || '']), 'info');
      }
    } catch (err) {
      this._toast(err.simulated ? i18n.getMessage('Network error (simulated). Please retry.') : err.message, 'error');
    } finally {
      this._busy = '';
    }
  };

  _onRequestSubmitted = e => {
    const {item} = e.detail;
    if (!this._work.some(w => w.id === item.id)) this._work = [item, ...this._work];
    this._notify({kind: 'request', title: i18n.getMessage('{0} submitted', [item.id]), body: item.title, target: {type: 'work', id: item.id}});
    this._toast(i18n.getMessage('{0} submitted — track it in My Work.', [item.id]), 'success', {
      label: i18n.getMessage('View'),
      handler: () => this._open({type: 'work', id: item.id})
    });
  };

  _onBooked = e => {
    const b = e.detail.booking;
    if (b.desk) {
      this._toast(i18n.getMessage('Desk {0} reserved for today.', [b.spaceName]));
      return;
    }
    this._notify({kind: 'workplace', title: i18n.getMessage('{0} booked', [b.spaceName]), body: `${b.date} · ${b.start}–${b.end}`, target: {type: 'place', id: b.spaceId}});
    this._toast(i18n.getMessage('{0} booked · {1}–{2}', [b.spaceName, b.start, b.end]));
  };

  _onToast = e => this._toast(e.detail.message, e.detail.tone);

  _onEventRegistered = e => {
    const {id, registered} = e.detail;
    this._events = this._events.map(ev => (ev.id === id ? {...ev, registered} : ev));
    const ev = this._events.find(x => x.id === id);
    this._toast(registered ? i18n.getMessage("You're registered for {0}.", [ev.title]) : i18n.getMessage('Registration cancelled.'), registered ? 'success' : 'info');
  };

  _onCommunity = e => {
    const {id, joined} = e.detail;
    this._communities = this._communities.map(c => (c.id === id ? {...c, joined} : c));
    const c = this._communities.find(x => x.id === id);
    this._toast(joined ? i18n.getMessage('Welcome to {0}!', [c.name]) : i18n.getMessage('You left {0}.', [c.name]), joined ? 'success' : 'info');
  };

  _onRecognized = e => {
    this._recognitions = [e.detail.recognition, ...this._recognitions];
  };

  _onDismissRec = e => {
    const {id} = e.detail;
    this._dismissed = [...this._dismissed, id];
    this._toast(i18n.getMessage('Recommendation dismissed.'), 'info', {
      label: i18n.getMessage('Undo'),
      handler: () => (this._dismissed = this._dismissed.filter(x => x !== id))
    });
  };

  _onRestoreRecs = () => {
    this._dismissed = [];
  };

  _onNotifRead = e => {
    this._notifications = this._notifications.map(n => (n.id === e.detail.id ? {...n, unread: false} : n));
  };

  _onNotifReadAll = () => {
    this._notifications = this._notifications.map(n => ({...n, unread: false}));
  };

  _onRetry = e => this._reload(e.detail.section);

  _closeDrawer = () => {
    this._drawer = null;
  };

  /* ---------- Render ---------- */

  _renderDrawerBody() {
    const d = this._drawer;
    if (!d || d.loading || d.error) return nothing;
    if (d.type === 'work') {
      return html`<e360-work-detail .item=${d.data?.item} busy=${this._busy}></e360-work-detail>`;
    }
    if (d.type === 'services') {
      return html`<e360-service-explorer
        .categories=${this._catalog?.categories || []}
        .services=${this._catalog?.services || []}
        categoryId=${d.data.categoryId || 'all'}
        serviceId=${d.data.serviceId || ''}
      ></e360-service-explorer>`;
    }
    const data =
      d.view === 'profile'
        ? {profile: this._profile}
        : d.view === 'team'
          ? {team: this._profile?.team || []}
          : d.view === 'event'
            ? {event: this._events.find(e => e.id === d.data.eventId)}
            : d.data;
    return html`<e360-drawer-views view=${d.view} .data=${data}></e360-drawer-views>`;
  }

  render() {
    const feed = this._feed;
    const profile = this._profile;
    const ld = this._loading;
    const er = this._errors;
    return html`
      <div
        class=${classMap({app: true, ready: this._ready})}
        @e360:open=${this._onOpen}
        @e360:navigate=${this._onNavigate}
        @e360:ask=${this._onAsk}
        @e360:work-action=${this._onWorkAction}
        @e360:request-submitted=${this._onRequestSubmitted}
        @e360:booked=${this._onBooked}
        @e360:toast=${this._onToast}
        @e360:event-registered=${this._onEventRegistered}
        @e360:community-changed=${this._onCommunity}
        @e360:recognized=${this._onRecognized}
        @e360:dismiss-rec=${this._onDismissRec}
        @e360:restore-recs=${this._onRestoreRecs}
        @e360:notification-read=${this._onNotifRead}
        @e360:notifications-read-all=${this._onNotifReadAll}
        @e360:retry=${this._onRetry}
        @e360:close-drawer=${this._closeDrawer}
        @e360-drawer:close=${this._closeDrawer}
      >
        <a class="skip" href="#main" @click=${e => {
          e.preventDefault();
          this.renderRoot.getElementById('main')?.focus();
        }}>${i18n.getMessage('Skip to main content')}</a>
        <div class="backdrop" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>

        <e360-global-header
          .employee=${profile?.employee}
          .notifications=${this._notifications}
          .workItems=${this._work}
          activeSection=${this._active}
          ?demo=${DATA_SOURCE === 'mock'}
        ></e360-global-header>

        <main id="main" tabindex="-1">
          ${er.profile || er.feed
            ? html`<div class="e-alert alert-bar" role="alert">
                <span>${i18n.getMessage('Part of your workspace could not be loaded.')}</span>
                <button class="e-btn e-btn-sm e-btn-danger" @click=${() => {
                  if (er.profile) this._reload('profile');
                  if (er.feed) this._reload('feed');
                }}>${i18n.getMessage('Retry')}</button>
              </div>`
            : nothing}

          <section id="sec-home" class="anchor" data-section="home" tabindex="-1" aria-label=${i18n.getMessage('Welcome')}>
            <e360-welcome-hero
              .employee=${profile?.employee}
              .agenda=${feed?.agenda || []}
              .brief=${feed?.brief}
              .suggestions=${feed?.suggestions || []}
              greeting=${this._greeting}
              dateLabel=${this._dateLabel}
            ></e360-welcome-hero>
          </section>

          <section class="reveal" data-section="home" aria-label=${i18n.getMessage('Discover Your Workplace')}>
            <e360-experience-carousel></e360-experience-carousel>
          </section>

          <section id="sec-my-work" class="anchor reveal" data-section="my-work" tabindex="-1" aria-label=${i18n.getMessage('My Work')}>
            <e360-my-work .items=${this._work} ?loading=${ld.work} error=${er.work || ''}></e360-my-work>
          </section>

          <section class="reveal" data-section="my-work" aria-label=${i18n.getMessage('Recommended For You')}>
            <e360-recommendations .items=${feed?.recommendations || []} .dismissed=${this._dismissed} ?loading=${ld.feed}></e360-recommendations>
          </section>

          <section id="sec-services" class="anchor reveal" data-section="services" tabindex="-1" aria-label=${i18n.getMessage('Services')}>
            <e360-service-categories
              .categories=${this._catalog?.categories || []}
              .services=${this._catalog?.services || []}
              ?loading=${ld.catalog || (!this._catalog && !er.catalog)}
            ></e360-service-categories>
          </section>

          <section id="sec-workplace" class="anchor reveal" data-section="workplace" tabindex="-1" aria-label=${i18n.getMessage('Workplace')}>
            <e360-indoor-map
              .workplace=${this._workplace}
              .people=${this._people}
              .focus=${this._mapFocus}
              ?loading=${ld.workplace}
              error=${er.workplace || ''}
            ></e360-indoor-map>
          </section>

          <section id="sec-explore" class="anchor reveal" data-section="explore" tabindex="-1" aria-label=${i18n.getMessage('Life at Work')}>
            <e360-life-at-work
              .events=${this._events}
              .announcements=${feed?.announcements || []}
              .campaigns=${feed?.campaigns || []}
              .communities=${this._communities}
              .people=${this._people}
              .categories=${feed?.recognitionCategories || []}
              .recognitions=${this._recognitions}
              ?loading=${ld.feed}
            ></e360-life-at-work>
          </section>

          <section class="reveal" data-section="explore" aria-label=${i18n.getMessage('Employee snapshot')}>
            <e360-profile-snapshot .profile=${profile} ?loading=${ld.profile}></e360-profile-snapshot>
          </section>
        </main>

        <footer>
          <span>${i18n.getMessage('Employee 360 · Northwind Labs (fictional)')}</span>
          <span>${i18n.getMessage('Demo build: sample data and simulated services. Not connected to live ServiceNow records.')}</span>
        </footer>

        <e360-drawer
          ?open=${!!this._drawer}
          heading=${this._drawer?.heading || ''}
          eyebrow=${this._drawer?.eyebrow || ''}
          ?loading=${!!this._drawer?.loading}
          error=${this._drawer?.error || ''}
          size=${this._drawer?.size || 'default'}
        >
          ${this._renderDrawerBody()}
        </e360-drawer>

        <e360-concierge .suggestions=${feed?.suggestions || []} .workItems=${this._work} .people=${this._people}></e360-concierge>
        <e360-toaster></e360-toaster>
      </div>
    `;
  }
}
