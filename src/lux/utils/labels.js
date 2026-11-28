import {i18n} from '@servicenow/aiux/aiux-services';

export function statusMeta(status) {
  switch (status) {
    case 'due':
      return {label: i18n.getMessage('Due today'), tone: 'warning'};
    case 'in-progress':
      return {label: i18n.getMessage('In progress'), tone: 'info'};
    case 'action-required':
      return {label: i18n.getMessage('Action required'), tone: 'danger'};
    case 'pending':
      return {label: i18n.getMessage('Pending'), tone: 'violet'};
    case 'submitted':
      return {label: i18n.getMessage('Submitted'), tone: 'info'};
    case 'completed':
      return {label: i18n.getMessage('Completed'), tone: 'success'};
    default:
      return {label: i18n.getMessage('Open'), tone: 'neutral'};
  }
}

export function priorityLabel(p) {
  if (p === 'high') return i18n.getMessage('High priority');
  if (p === 'low') return i18n.getMessage('Low priority');
  return i18n.getMessage('Medium priority');
}

export function typeLabel(t) {
  if (t === 'approval') return i18n.getMessage('Approval');
  if (t === 'request') return i18n.getMessage('Request');
  return i18n.getMessage('Task');
}

export function dueLabel(item) {
  if (item.status === 'completed') return i18n.getMessage('Done');
  const d = item.dueInDays;
  if (d < 0) return i18n.getMessage('Overdue');
  if (d === 0) return i18n.getMessage('Due today');
  if (d === 1) return i18n.getMessage('Due tomorrow');
  return i18n.getMessage('Due in {0} days', [String(d)]);
}

export function actionLabel(item) {
  switch (item.action) {
    case 'update-goals':
      return i18n.getMessage('Update goals');
    case 'resume-course':
      return i18n.getMessage('Resume');
    case 'enroll':
      return i18n.getMessage('Enroll');
    case 'track':
      return i18n.getMessage('Track');
    case 'provide-info':
      return i18n.getMessage('Provide info');
    case 'approve':
      return i18n.getMessage('Review');
    default:
      return i18n.getMessage('Open');
  }
}

export function zoneLabel(type) {
  const map = {
    reception: i18n.getMessage('Reception'),
    meeting: i18n.getMessage('Meeting room'),
    conference: i18n.getMessage('Conference room'),
    cafeteria: i18n.getMessage('Cafeteria'),
    wellness: i18n.getMessage('Wellness room'),
    collab: i18n.getMessage('Collaboration area'),
    quiet: i18n.getMessage('Quiet zone'),
    workspace: i18n.getMessage('Open workspace'),
    restroom: i18n.getMessage('Restrooms'),
    elevator: i18n.getMessage('Elevators'),
    stairs: i18n.getMessage('Stairs'),
    exit: i18n.getMessage('Emergency exit')
  };
  return map[type] || type;
}

export function availabilityMeta(a) {
  if (a === 'available') return {label: i18n.getMessage('Available'), tone: 'success'};
  if (a === 'soon') return {label: i18n.getMessage('Available soon'), tone: 'warning'};
  if (a === 'busy') return {label: i18n.getMessage('In use'), tone: 'danger'};
  return null;
}

export function deskStatusLabel(s) {
  if (s === 'free') return i18n.getMessage('Free');
  if (s === 'reserved') return i18n.getMessage('Reserved');
  return i18n.getMessage('Occupied');
}
