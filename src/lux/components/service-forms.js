import {i18n} from '@servicenow/aiux/aiux-services';
import {LEAVE, POLICIES} from '../data/employee-data.js';

/**
 * Declarative request-form schemas. Each field supports:
 *   type: text | textarea | select | date | number | checkbox | radio
 *   required, minLength, min, max, pattern, patternMsg, hint, options
 *   validate(value, values) → error message | ''
 * `summary(values)` produces the short description stored on the request.
 */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const daysBetween = (a, b) => Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 86400000) + 1;

export function getFormSchema(key) {
  const opt = (value, label) => ({value, label});
  switch (key) {
    case 'leave':
      return {
        submitLabel: i18n.getMessage('Submit leave request'),
        fields: [
          {
            name: 'leaveType',
            label: i18n.getMessage('Leave type'),
            type: 'select',
            required: true,
            options: LEAVE.breakdown.map(b => opt(b.type, i18n.getMessage('{0} ({1} available)', [b.type, String(b.available)])))
          },
          {name: 'start', label: i18n.getMessage('Start date'), type: 'date', required: true, validate: v => (v && v < today() ? i18n.getMessage('Start date cannot be in the past.') : '')},
          {
            name: 'end',
            label: i18n.getMessage('End date'),
            type: 'date',
            required: true,
            validate: (v, all) => {
              if (!v || !all.start) return '';
              if (v < all.start) return i18n.getMessage('End date must be on or after the start date.');
              const bucket = LEAVE.breakdown.find(b => b.type === all.leaveType);
              const days = daysBetween(all.start, v);
              if (bucket && days > bucket.available) {
                return i18n.getMessage('That is {0} days, but you have {1} {2} days available.', [String(days), String(bucket.available), bucket.type.toLowerCase()]);
              }
              return '';
            }
          },
          {name: 'reason', label: i18n.getMessage('Note for your manager (optional)'), type: 'textarea'}
        ],
        summary: v => i18n.getMessage('{0}: {1} to {2}', [v.leaveType, v.start, v.end])
      };
    case 'bank':
      return {
        submitLabel: i18n.getMessage('Submit bank change'),
        notice: i18n.getMessage('For your security, bank details are encrypted and never shown in full after submission.'),
        fields: [
          {name: 'holder', label: i18n.getMessage('Account holder name'), type: 'text', required: true, autocomplete: 'name'},
          {name: 'routing', label: i18n.getMessage('Routing number'), type: 'text', required: true, inputmode: 'numeric', pattern: /^\d{9}$/, patternMsg: i18n.getMessage('Routing numbers have exactly 9 digits.')},
          {name: 'account', label: i18n.getMessage('Account number'), type: 'password', required: true, inputmode: 'numeric', pattern: /^\d{6,17}$/, patternMsg: i18n.getMessage('Account numbers have 6 to 17 digits.')},
          {
            name: 'account2',
            label: i18n.getMessage('Confirm account number'),
            type: 'password',
            required: true,
            inputmode: 'numeric',
            validate: (v, all) => (v && v !== all.account ? i18n.getMessage('Account numbers do not match.') : '')
          },
          {name: 'consent', label: i18n.getMessage('I authorise payroll to deposit my salary into this account.'), type: 'checkbox', required: true}
        ],
        summary: v => i18n.getMessage('Bank account ending {0}', [String(v.account).slice(-4)])
      };
    case 'reimbursement':
      return {
        submitLabel: i18n.getMessage('Submit claim'),
        fields: [
          {name: 'category', label: i18n.getMessage('Expense category'), type: 'select', required: true, options: [opt('travel', i18n.getMessage('Travel')), opt('meals', i18n.getMessage('Meals')), opt('learning', i18n.getMessage('Learning & books')), opt('home-office', i18n.getMessage('Home office'))]},
          {name: 'amount', label: i18n.getMessage('Amount (USD)'), type: 'number', required: true, min: 1, max: 5000, hint: i18n.getMessage('Claims over $5,000 need a finance pre-approval.')},
          {name: 'date', label: i18n.getMessage('Expense date'), type: 'date', required: true, validate: v => (v && v > today() ? i18n.getMessage('Expense date cannot be in the future.') : '')},
          {name: 'details', label: i18n.getMessage('Business purpose'), type: 'textarea', required: true, minLength: 10}
        ],
        summary: v => i18n.getMessage('{0} claim', [v.category])
      };
    case 'infoChange':
      return {
        submitLabel: i18n.getMessage('Submit change'),
        fields: [
          {name: 'field', label: i18n.getMessage('What would you like to change?'), type: 'select', required: true, options: [opt('address', i18n.getMessage('Home address')), opt('emergency', i18n.getMessage('Emergency contact')), opt('preferred', i18n.getMessage('Preferred name')), opt('phone', i18n.getMessage('Personal phone'))]},
          {name: 'value', label: i18n.getMessage('New details'), type: 'textarea', required: true, minLength: 5},
          {name: 'effective', label: i18n.getMessage('Effective date'), type: 'date', required: true}
        ],
        summary: v => i18n.getMessage('Update {0}', [v.field])
      };
    case 'letter':
      return {
        submitLabel: i18n.getMessage('Request letter'),
        fields: [
          {name: 'letterType', label: i18n.getMessage('Letter type'), type: 'select', required: true, options: [opt('verification', i18n.getMessage('Employment verification')), opt('visa', i18n.getMessage('Visa support')), opt('address', i18n.getMessage('Address proof'))]},
          {name: 'addressee', label: i18n.getMessage('Addressed to'), type: 'text', required: true, hint: i18n.getMessage('e.g. the name of your bank or embassy')},
          {name: 'includeSalary', label: i18n.getMessage('Include salary details'), type: 'checkbox'},
          {name: 'delivery', label: i18n.getMessage('Delivery'), type: 'radio', required: true, options: [opt('email', i18n.getMessage('Signed PDF by email')), opt('print', i18n.getMessage('Printed copy at reception'))]}
        ],
        summary: v => i18n.getMessage('{0} letter for {1}', [v.letterType, v.addressee])
      };
    case 'inquiry':
      return {
        submitLabel: i18n.getMessage('Send to HR'),
        fields: [
          {name: 'subject', label: i18n.getMessage('Subject'), type: 'text', required: true},
          {name: 'details', label: i18n.getMessage('Your question'), type: 'textarea', required: true, minLength: 20},
          {name: 'confidential', label: i18n.getMessage('This is a confidential matter'), type: 'checkbox'}
        ],
        summary: v => v.subject
      };
    case 'policyQuestion':
      return {
        submitLabel: i18n.getMessage('Ask about policy'),
        fields: [
          {name: 'policy', label: i18n.getMessage('Policy'), type: 'select', required: true, options: POLICIES.map(p => opt(p.id, p.title))},
          {name: 'question', label: i18n.getMessage('What would you like clarified?'), type: 'textarea', required: true, minLength: 20}
        ],
        summary: v => i18n.getMessage('Question about {0}', [POLICIES.find(p => p.id === v.policy)?.title || v.policy])
      };
    case 'laptop':
      return {
        submitLabel: i18n.getMessage('Request laptop'),
        fields: [
          {name: 'model', label: i18n.getMessage('Model'), type: 'radio', required: true, options: [opt('standard', i18n.getMessage('Standard 14" · 16 GB')), opt('developer', i18n.getMessage('Developer 16" · 32 GB')), opt('light', i18n.getMessage('Ultralight 13" · 16 GB'))]},
          {name: 'reason', label: i18n.getMessage('Reason'), type: 'select', required: true, options: [opt('replacement', i18n.getMessage('Replacement (end of life)')), opt('broken', i18n.getMessage('Damaged device')), opt('upgrade', i18n.getMessage('Role requires upgrade'))]},
          {
            name: 'justification',
            label: i18n.getMessage('Justification'),
            type: 'textarea',
            validate: (v, all) => (all.reason === 'upgrade' && (!v || v.trim().length < 15) ? i18n.getMessage('Upgrades need a justification of at least 15 characters.') : '')
          },
          {name: 'ship', label: i18n.getMessage('Deliver to'), type: 'select', required: true, options: [opt('A', i18n.getMessage('Building A · IT Bar')), opt('B', i18n.getMessage('Building B · Reception')), opt('home', i18n.getMessage('Home address on file'))]}
        ],
        summary: v => i18n.getMessage('{0} laptop', [v.model])
      };
    case 'software':
      return {
        submitLabel: i18n.getMessage('Request access'),
        fields: [
          {name: 'app', label: i18n.getMessage('Application'), type: 'select', required: true, options: [opt('analytics', i18n.getMessage('Analytics Studio')), opt('design', i18n.getMessage('Prototyping tool')), opt('diagram', i18n.getMessage('Diagramming suite')), opt('ide', i18n.getMessage('Developer IDE (pro)'))]},
          {name: 'justification', label: i18n.getMessage('Business justification'), type: 'textarea', required: true, minLength: 15},
          {name: 'costCenter', label: i18n.getMessage('Cost center'), type: 'text', required: true, pattern: /^CC-\d{4}$/i, patternMsg: i18n.getMessage('Use the format CC-1234.'), hint: 'CC-1234'}
        ],
        summary: v => i18n.getMessage('Access to {0}', [v.app])
      };
    case 'issue':
      return {
        submitLabel: i18n.getMessage('Report issue'),
        fields: [
          {name: 'category', label: i18n.getMessage('Category'), type: 'select', required: true, options: [opt('hardware', i18n.getMessage('Hardware')), opt('network', i18n.getMessage('Network / Wi-Fi')), opt('access', i18n.getMessage('Account & access')), opt('app', i18n.getMessage('Application'))]},
          {name: 'urgency', label: i18n.getMessage('Impact'), type: 'radio', required: true, options: [opt('low', i18n.getMessage('Minor inconvenience')), opt('medium', i18n.getMessage('Slowing me down')), opt('high', i18n.getMessage('Blocking my work'))]},
          {name: 'short', label: i18n.getMessage('Short description'), type: 'text', required: true, minLength: 5},
          {name: 'details', label: i18n.getMessage('Details'), type: 'textarea'}
        ],
        summary: v => v.short
      };
    case 'training':
      return {
        submitLabel: i18n.getMessage('Register'),
        fields: [
          {name: 'program', label: i18n.getMessage('Program'), type: 'select', required: true, options: [opt('ai-leaders', i18n.getMessage('AI for Product Leaders (4 weeks)')), opt('negotiation', i18n.getMessage('Negotiation Essentials (2 days)')), opt('storytelling', i18n.getMessage('Storytelling with Data (1 day)'))]},
          {name: 'cohort', label: i18n.getMessage('Preferred cohort'), type: 'radio', required: true, options: [opt('next', i18n.getMessage('Next month')), opt('later', i18n.getMessage('Next quarter'))]},
          {name: 'managerAware', label: i18n.getMessage('I have discussed this with my manager'), type: 'checkbox', required: true}
        ],
        summary: v => i18n.getMessage('Registration: {0}', [v.program])
      };
    case 'facilities':
      return {
        submitLabel: i18n.getMessage('Submit request'),
        fields: [
          {name: 'kind', label: i18n.getMessage('Request type'), type: 'select', required: true, options: [opt('temperature', i18n.getMessage('Temperature')), opt('cleaning', i18n.getMessage('Cleaning')), opt('furniture', i18n.getMessage('Furniture')), opt('lighting', i18n.getMessage('Lighting'))]},
          {name: 'where', label: i18n.getMessage('Location'), type: 'text', required: true, hint: i18n.getMessage('e.g. Building A, Floor 3, near desk A3-D12')},
          {name: 'details', label: i18n.getMessage('Details'), type: 'textarea', required: true, minLength: 10}
        ],
        summary: v => i18n.getMessage('{0} — {1}', [v.kind, v.where])
      };
    default:
      return null;
  }
}

export function validateField(field, values) {
  const v = values[field.name];
  const empty = v === undefined || v === null || v === '' || v === false;
  if (field.required && empty) {
    return field.type === 'checkbox' ? i18n.getMessage('Please confirm to continue.') : i18n.getMessage('This field is required.');
  }
  if (!empty && field.minLength && String(v).trim().length < field.minLength) {
    return i18n.getMessage('Please enter at least {0} characters.', [String(field.minLength)]);
  }
  if (!empty && field.pattern && !field.pattern.test(String(v).trim())) return field.patternMsg;
  if (!empty && field.type === 'number') {
    const n = Number(v);
    if (Number.isNaN(n)) return i18n.getMessage('Enter a number.');
    if (field.min !== undefined && n < field.min) return i18n.getMessage('Minimum is {0}.', [String(field.min)]);
    if (field.max !== undefined && n > field.max) return i18n.getMessage('Maximum is {0}.', [String(field.max)]);
  }
  return field.validate ? field.validate(v, values) : '';
}
