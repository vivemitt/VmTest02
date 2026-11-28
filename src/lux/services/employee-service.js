/**
 * Employee 360 — employee data service (mock implementation).
 *
 * UI components never import the dataset directly; they call these async
 * functions (via the home page loader or event handlers). Each function
 * documents the ServiceNow source it is designed to be backed by, so the
 * mock body can be replaced with `aiuxFetch` calls to the Table API or a
 * scripted REST API without touching any component.
 *
 *   Profile ............ sys_user, sn_hr_core_profile
 *   Work items ......... task, sc_req_item, sn_hr_core_case, sysapproval_approver
 *   Notifications ...... sys_notification / activity subscriptions
 *   Policies ........... kb_knowledge
 *   Services ........... sc_cat_item, sn_hr_core_service, topic taxonomy
 *   Events & comms ..... sn_cd_content (Content Delivery), sn_cd_campaign
 *   Recognition ........ custom table (e.g. x_<scope>_recognition)
 *
 * All operations respect the signed-in user's ACLs when wired to the
 * platform; the mock never exposes sensitive fields without an explicit
 * reveal request (see revealSensitive()).
 */
import {
  ANNOUNCEMENTS,
  BENEFITS,
  CAMPAIGNS,
  COMMUNITIES,
  CONCIERGE_SUGGESTIONS,
  EMPLOYEE,
  EVENTS,
  GOALS,
  HOLIDAYS,
  LEARNING,
  LEAVE,
  MILESTONES,
  NOTIFICATIONS,
  PAYSLIPS,
  PEOPLE,
  POLICIES,
  RECOGNITION_CATEGORIES,
  RECOGNITIONS,
  RECOMMENDATIONS,
  SERVICE_CATEGORIES,
  SERVICES,
  TEAM_IDS,
  TODAY_AGENDA,
  WORK_ITEMS,
  WORKPLACE_BRIEF
} from '../data/employee-data.js';
import {deepClone, isoFromOffset, nextNumber, roundTrip, DATA_SOURCE} from './service-config.js';

/** Session-scoped mock persistence: mutations survive until reload. */
const WORK_ITEMS_STATE = deepClone(WORK_ITEMS);

function resolveWorkItem(item, base) {
  return {
    ...deepClone(item),
    due: isoFromOffset(item.dueOffset, base),
    dueInDays: item.dueOffset,
    timeline: item.timeline.map(t => ({...t, date: isoFromOffset(t.offset, base)}))
  };
}

/* ---------- Profile ---------- */

/** sys_user + HR profile. Sensitive values are stripped. */
export async function getProfile() {
  await roundTrip(300);
  const base = new Date();
  const safe = deepClone(EMPLOYEE);
  delete safe.sensitive;
  safe.tenureYears = Math.floor((base.getTime() - new Date(`${safe.joinDate}T12:00:00Z`).getTime()) / (365.25 * 86400000));
  return {
    source: DATA_SOURCE,
    employee: safe,
    leave: {
      ...deepClone(LEAVE),
      upcoming: {...LEAVE.upcoming, date: isoFromOffset(LEAVE.upcoming.dateOffset, base)}
    },
    learning: deepClone(LEARNING),
    goals: deepClone(GOALS),
    benefits: deepClone(BENEFITS),
    milestones: MILESTONES.map(m => ({...m, date: isoFromOffset(m.dateOffset, base), inDays: m.dateOffset})),
    team: TEAM_IDS.map(id => deepClone(PEOPLE.find(p => p.id === id)))
  };
}

/** Explicit, user-initiated reveal of a sensitive field (would be ACL-checked server-side). */
export async function revealSensitive(field) {
  await roundTrip(500);
  const map = {
    employeeNumber: EMPLOYEE.sensitive.employeeNumber,
    bank: `•••• ${EMPLOYEE.sensitive.bankLast4}`,
    annualBase: {amount: EMPLOYEE.sensitive.annualBase, currency: EMPLOYEE.sensitive.currency}
  };
  return map[field];
}

/* ---------- Home feed ---------- */

export async function getHomeFeed() {
  await roundTrip(350);
  const base = new Date();
  return {
    agenda: deepClone(TODAY_AGENDA),
    brief: deepClone(WORKPLACE_BRIEF),
    recommendations: deepClone(RECOMMENDATIONS),
    events: EVENTS.map(e => ({...deepClone(e), date: isoFromOffset(e.dateOffset, base), registered: false})),
    announcements: ANNOUNCEMENTS.map(a => ({...a, date: isoFromOffset(a.dateOffset, base)})),
    campaigns: deepClone(CAMPAIGNS),
    communities: deepClone(COMMUNITIES),
    recognitionCategories: deepClone(RECOGNITION_CATEGORIES),
    recognitions: deepClone(RECOGNITIONS),
    suggestions: [...CONCIERGE_SUGGESTIONS]
  };
}

/* ---------- Work items ---------- */

export async function getWorkItems() {
  await roundTrip(420);
  const base = new Date();
  return WORK_ITEMS_STATE.map(i => resolveWorkItem(i, base));
}

export async function getWorkItemDetail(id) {
  await roundTrip(380);
  const item = WORK_ITEMS_STATE.find(i => i.id === id);
  if (!item) throw new Error('Record not found');
  return resolveWorkItem(item, new Date());
}

/** Complete a task (task.state → Closed Complete). */
export async function completeTask(id, note = '') {
  await roundTrip(600);
  const item = WORK_ITEMS_STATE.find(i => i.id === id);
  if (!item) throw new Error('Record not found');
  item.status = 'completed';
  item.needsAction = false;
  item.stage = item.stages.length - 1;
  item.timeline = [...item.timeline, {label: note ? `Completed — ${note}` : 'Marked complete', offset: 0, by: EMPLOYEE.name}];
  return resolveWorkItem(item, new Date());
}

/** Approve / reject (sysapproval_approver.state). Rejection requires a comment. */
export async function decideApproval(id, decision, comment = '') {
  await roundTrip(650);
  if (decision === 'rejected' && !comment.trim()) {
    throw new Error('A comment is required to reject');
  }
  const item = WORK_ITEMS_STATE.find(i => i.id === id);
  if (!item) throw new Error('Record not found');
  item.status = 'completed';
  item.decision = decision;
  item.needsAction = false;
  item.stage = item.stages.length - 1;
  item.timeline = [
    ...item.timeline,
    {label: decision === 'approved' ? 'Approved by Alex Morgan' : `Rejected by Alex Morgan — ${comment}`, offset: 0, by: EMPLOYEE.name}
  ];
  return resolveWorkItem(item, new Date());
}

/** Provide requested info on a request (adds a comment, moves the stage forward). */
export async function provideInfo(id, comment) {
  await roundTrip(550);
  const item = WORK_ITEMS_STATE.find(i => i.id === id);
  if (!item) throw new Error('Record not found');
  item.status = 'in-progress';
  item.needsAction = false;
  item.stage = Math.min(item.stage + 1, item.stages.length - 1);
  item.timeline = [...item.timeline, {label: `Info provided — ${comment}`, offset: 0, by: EMPLOYEE.name}];
  return resolveWorkItem(item, new Date());
}

/* ---------- Services ---------- */

export async function getServiceCatalog() {
  await roundTrip(260);
  return {categories: deepClone(SERVICE_CATEGORIES), services: deepClone(SERVICES)};
}

/**
 * Submit a catalog / HR request (sc_req_item or sn_hr_core_case).
 * Returns the new work item so My Work updates immediately.
 */
export async function submitServiceRequest(serviceId, values) {
  await roundTrip(800);
  const service = SERVICES.find(s => s.id === serviceId);
  if (!service) throw new Error('Unknown service');
  const isHr = ['hr', 'pay', 'time'].includes(service.category);
  const id = nextNumber(isHr ? 'HRC' : 'RITM');
  const item = {
    id,
    type: 'request',
    title: service.title,
    description: values.__summary || service.description,
    priority: values.urgency === 'high' ? 'high' : 'medium',
    dueOffset: 3,
    status: 'submitted',
    needsAction: false,
    action: 'track',
    stages: ['Submitted', 'In review', 'Fulfilling', 'Completed'],
    stage: 0,
    owner: isHr ? 'HR Operations' : service.category === 'it' ? 'IT Service Desk' : 'Workplace Services',
    timeline: [{label: 'Request submitted from Employee 360', offset: 0, by: EMPLOYEE.name}],
    isNew: true
  };
  WORK_ITEMS_STATE.unshift(item);
  return resolveWorkItem(item, new Date());
}

/** Read-only info views for "info" services. */
export async function getInfoView(view) {
  await roundTrip(420);
  const base = new Date();
  switch (view) {
    case 'payslips':
      return {view, payslips: PAYSLIPS.map(p => ({...p, payDate: isoFromOffset(p.payDateOffset, base)}))};
    case 'holidays':
      return {view, holidays: HOLIDAYS.map(h => ({...h, date: isoFromOffset(h.dateOffset, base)}))};
    case 'leave':
      return {view, leave: deepClone(LEAVE)};
    case 'benefits':
      return {view, benefits: deepClone(BENEFITS)};
    case 'goals':
      return {view, goals: deepClone(GOALS)};
    case 'learning':
      return {view, learning: deepClone(LEARNING)};
    case 'itTickets':
      return {
        view,
        tickets: WORK_ITEMS_STATE.filter(i => i.id.startsWith('RITM')).map(i => resolveWorkItem(i, base))
      };
    default:
      return {view};
  }
}

/* ---------- Policies ---------- */

export async function getPolicy(id) {
  await roundTrip(400);
  const p = POLICIES.find(x => x.id === id);
  if (!p) throw new Error('Article not found');
  return deepClone(p);
}

export function listPolicies() {
  return deepClone(POLICIES);
}

/* ---------- People ---------- */

export function listPeople() {
  return deepClone(PEOPLE);
}

export async function getPerson(id) {
  await roundTrip(300);
  const p = PEOPLE.find(x => x.id === id);
  if (!p) throw new Error('Person not found');
  const person = deepClone(p);
  if (!person.shareLocation) {
    // Privacy: desk-level location is withheld when the colleague opted out.
    person.location = {building: person.location.building, floor: null, desk: null};
  }
  return person;
}

/* ---------- Engagement ---------- */

export async function registerForEvent(id, register = true) {
  await roundTrip(500);
  const ev = EVENTS.find(e => e.id === id);
  if (!ev) throw new Error('Event not found');
  return {id, registered: register};
}

export async function submitRecognition({toId, category, message}) {
  await roundTrip(700);
  const to = PEOPLE.find(p => p.id === toId);
  if (!to) throw new Error('Choose a colleague');
  if (!category) throw new Error('Choose a category');
  if (!message || message.trim().length < 10) throw new Error('Message too short');
  return {
    id: `rc-${Date.now()}`,
    from: EMPLOYEE.name,
    to: to.name,
    category,
    message: message.trim(),
    minutesAgo: 0
  };
}

export async function submitSurvey(answers) {
  await roundTrip(600);
  return {received: true, answers};
}

export async function setCommunityMembership(id, joined) {
  await roundTrip(350);
  return {id, joined};
}

export async function getNotifications() {
  await roundTrip(250);
  return deepClone(NOTIFICATIONS);
}

