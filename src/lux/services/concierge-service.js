/**
 * Ask Employee 360 — concierge provider.
 *
 * THIS IS A SIMULATED ASSISTANT. MockConciergeProvider matches intents with
 * deterministic rules over the mock dataset; it does not call an LLM. Every
 * response carries `simulated: true` and the UI labels it accordingly.
 *
 * To connect an approved model or ServiceNow AI capability (e.g. Now Assist
 * skills / Virtual Agent via a scripted REST endpoint), implement the same
 * `respond()` contract and register it with setConciergeProvider():
 *
 *   class NowAssistProvider {
 *     async respond({message, history, context}) {
 *       const res = await aiuxFetch('/api/x_labgj_employee_3/concierge', {
 *         method: 'POST', body: JSON.stringify({message, history, context})
 *       });
 *       return {...(await res.json()), simulated: false};
 *     }
 *   }
 */
import {i18n} from '@servicenow/aiux/aiux-services';
import {LEAVE, PEOPLE, POLICIES, WORKPLACE_BRIEF, BENEFITS} from '../data/employee-data.js';
import {FLOORS, ZONE_TYPES} from '../data/workplace-data.js';
import {roundTrip} from './service-config.js';
import {searchAll} from './search-service.js';

const SPACES = Object.values(FLOORS).flatMap(f => f.spaces);

function has(text, ...patterns) {
  return patterns.some(p => p.test(text));
}

function locationCard(space) {
  return {
    kind: 'location',
    spaceId: space.id,
    name: space.name,
    type: space.type,
    typeLabel: ZONE_TYPES[space.type]?.label,
    building: space.building,
    floor: space.floor,
    capacity: space.capacity,
    availability: space.availability,
    availabilityNote: space.availabilityNote,
    hours: space.hours,
    facilities: space.facilities,
    bookable: Boolean(ZONE_TYPES[space.type]?.bookable)
  };
}

class MockConciergeProvider {
  async respond({message, context = {}}) {
    await roundTrip(700 + Math.min(message.length * 8, 600));
    const text = message.toLowerCase();
    const base = {simulated: true, cards: [], suggestions: []};

    // Bank / payroll details
    if (has(text, /bank/, /direct deposit/, /payroll account/, /salary account/)) {
      return {
        ...base,
        text: i18n.getMessage("I can help you update your payroll banking information. Let's get started."),
        cards: [
          {
            kind: 'service',
            serviceId: 'bank-details',
            title: i18n.getMessage('Update bank details'),
            description: i18n.getMessage('Takes about 2 minutes. Changes apply from the next pay cycle.'),
            cta: i18n.getMessage('Start request')
          }
        ],
        suggestions: [i18n.getMessage('When is the next payday?'), i18n.getMessage('Show my payslips')]
      };
    }

    // Policies
    const policy = POLICIES.find(p => p.keywords.some(k => text.includes(k)) && has(text, /polic/, /rule/, /guideline/, /how does/, /what is/, /entitle/));
    if (policy) {
      return {
        ...base,
        text: i18n.getMessage("Here's a summary of the {0}, along with the official policy document.", [policy.title]),
        cards: [
          {
            kind: 'policy',
            policyId: policy.id,
            title: policy.title,
            version: policy.version,
            effective: policy.effective,
            summary: policy.summary
          }
        ],
        suggestions: [i18n.getMessage('Ask HR a question'), i18n.getMessage('How many leaves do I have?')]
      };
    }

    // Leave balance
    if (has(text, /\bleaves?\b/, /\bpto\b/, /vacation/, /days off/, /time off/) && !has(text, /apply|request|book|take/)) {
      return {
        ...base,
        text: i18n.getMessage('You have {0} available leave days.', [String(LEAVE.available)]),
        cards: [{kind: 'leave', available: LEAVE.available, total: LEAVE.totalAnnual, breakdown: LEAVE.breakdown}],
        suggestions: [i18n.getMessage('Apply for leave'), i18n.getMessage('Show the holiday calendar')]
      };
    }
    if (has(text, /apply for leave/, /request leave/, /take leave/, /book leave/, /apply leave/)) {
      return {
        ...base,
        text: i18n.getMessage("Sure — let's file a leave request. You have {0} days available.", [String(LEAVE.available)]),
        cards: [
          {
            kind: 'service',
            serviceId: 'apply-leave',
            title: i18n.getMessage('Apply for leave'),
            description: i18n.getMessage('Choose dates and leave type. Your manager is notified automatically.'),
            cta: i18n.getMessage('Open leave form')
          }
        ]
      };
    }

    // Named spaces (rooms, amenities)
    const space = SPACES.find(s => s.name.length > 2 && new RegExp(`\\b${s.name.toLowerCase()}\\b`).test(text));
    if (space) {
      const typeLabel = ZONE_TYPES[space.type]?.label || '';
      return {
        ...base,
        text:
          space.type === 'meeting' || space.type === 'conference'
            ? i18n.getMessage('{0} {1} is on Floor {2}, Building {3}. Would you like directions?', [typeLabel, space.name, String(space.floor), space.building])
            : i18n.getMessage('{0} is on Floor {1}, Building {2}. Would you like directions?', [space.name, String(space.floor), space.building]),
        cards: [locationCard(space)],
        suggestions: [i18n.getMessage('Find a free meeting room'), i18n.getMessage('When is the cafeteria open?')]
      };
    }

    // People
    const person = PEOPLE.find(p => {
      const [first, last] = p.name.toLowerCase().split(' ');
      return text.includes(p.name.toLowerCase()) || (text.includes(last) && last.length > 3) || new RegExp(`\\b${first}\\b`).test(text);
    });
    if (person) {
      return {
        ...base,
        text: person.shareLocation
          ? i18n.getMessage('{0} is a {1} in {2}, based in Building {3}, Floor {4}.', [person.name, person.title, person.department, person.location.building, String(person.location.floor)])
          : i18n.getMessage('{0} is a {1} in {2}. They have chosen not to share their desk location.', [person.name, person.title, person.department]),
        cards: [{kind: 'person', personId: person.id}],
        suggestions: [i18n.getMessage('Who is on my team?')]
      };
    }

    // Cafeteria / food
    if (has(text, /cafeteria/, /lunch/, /food/, /coffee/, /canteen/, /eat/)) {
      const cafe = SPACES.find(s => s.id === 'A1-B4');
      return {
        ...base,
        text: i18n.getMessage("The Commons on Floor 1, Building A is open {0}. Today's special is {1}.", [cafe.hours, WORKPLACE_BRIEF.cafeteriaSpecial]),
        cards: [locationCard(cafe), locationCard(SPACES.find(s => s.id === 'B1-T3'))]
      };
    }

    // Book a room
    if (has(text, /book/, /free room/, /available room/, /meeting room/, /room for/)) {
      const free = SPACES.filter(s => ['meeting', 'conference'].includes(s.type) && s.availability === 'available').slice(0, 3);
      return {
        ...base,
        text: i18n.getMessage('These rooms are free right now near you:'),
        cards: free.map(locationCard)
      };
    }

    // Work summary
    if (has(text, /task/, /todo/, /to-do/, /pending/, /approval/, /what do i need/, /my work/)) {
      const pending = (context.workItems || []).filter(w => w.needsAction);
      return {
        ...base,
        text: i18n.getMessage('You have {0} items that need your action. The most urgent is "{1}".', [String(pending.length), pending[0]?.title || '—']),
        cards: [
          {
            kind: 'list',
            title: i18n.getMessage('Needs your action'),
            items: pending.slice(0, 4).map(w => ({label: w.title, sub: w.id, target: {type: 'work', id: w.id}}))
          }
        ]
      };
    }

    // Payslip
    if (has(text, /payslip/, /pay slip/, /payday/, /salary/, /paycheck/)) {
      return {
        ...base,
        text: i18n.getMessage('Your latest payslip is ready. Pay is deposited on the last working day of each month.'),
        cards: [
          {kind: 'service', serviceId: 'payslips', title: i18n.getMessage('Payslips'), description: i18n.getMessage('View your last three payslips.'), cta: i18n.getMessage('View payslips')}
        ]
      };
    }

    // IT
    if (has(text, /laptop/, /computer/, /wifi/, /vpn/, /password/, /broken/, /not working/, /software/, /it issue/)) {
      return {
        ...base,
        text: i18n.getMessage("Sorry you're having trouble. I can open a ticket with the IT Service Desk, or you can track an existing request."),
        cards: [
          {kind: 'service', serviceId: 'report-issue', title: i18n.getMessage('Report technical issue'), description: i18n.getMessage('Typical first response in under 2 hours.'), cta: i18n.getMessage('Report issue')},
          {kind: 'service', serviceId: 'track-it', title: i18n.getMessage('Track IT tickets'), description: i18n.getMessage('See RITM0041877 and other open requests.'), cta: i18n.getMessage('Track tickets')}
        ]
      };
    }

    // Benefits
    if (has(text, /benefit/, /insurance/, /medical/, /dental/, /401k/, /enrol/)) {
      return {
        ...base,
        text: i18n.getMessage('Open enrollment closes in {0} days. Here are your current elections.', [String(BENEFITS.enrollmentWindowCloses)]),
        cards: [
          {
            kind: 'list',
            title: i18n.getMessage('Current benefits'),
            items: BENEFITS.plans.map(p => ({label: `${p.kind} · ${p.name}`, sub: p.coverage}))
          },
          {kind: 'service', serviceId: 'benefits-enrollment', title: i18n.getMessage('Benefits enrollment'), description: i18n.getMessage('Review plans and confirm elections.'), cta: i18n.getMessage('Review benefits')}
        ]
      };
    }

    // Greeting / capabilities
    if (has(text, /^(hi|hello|hey)\b/, /what can you do/, /help/)) {
      return {
        ...base,
        text: i18n.getMessage('Hi Alex! I can answer HR and policy questions, find people and places, check your balances and start requests for you.'),
        suggestions: [
          i18n.getMessage('How many leaves do I have?'),
          i18n.getMessage('Where is meeting room Orion?'),
          i18n.getMessage('What is the parental leave policy?')
        ]
      };
    }

    // Fallback: search
    const results = searchAll(message);
    const items = [
      ...results.services.map(s => ({label: s.title, sub: i18n.getMessage('Service'), target: {type: 'service', id: s.id}})),
      ...results.policies.map(p => ({label: p.title, sub: p.id, target: {type: 'policy', id: p.id}})),
      ...results.places.map(p => ({label: p.name, sub: i18n.getMessage('Building {0} · Floor {1}', [p.building, String(p.floor)]), target: {type: 'place', id: p.id}}))
    ].slice(0, 4);
    return {
      ...base,
      text: items.length
        ? i18n.getMessage("I couldn't find an exact answer, but these look relevant:")
        : i18n.getMessage("I don't have an answer for that yet. Would you like to ask HR directly?"),
      cards: [
        ...(items.length ? [{kind: 'list', title: i18n.getMessage('Related'), items}] : []),
        {kind: 'service', serviceId: 'hr-inquiry', title: i18n.getMessage('General HR inquiry'), description: i18n.getMessage('An HR specialist usually replies within one business day.'), cta: i18n.getMessage('Ask HR')}
      ]
    };
  }
}

let provider = new MockConciergeProvider();

export function setConciergeProvider(next) {
  provider = next;
}

export function isSimulatedProvider() {
  return provider instanceof MockConciergeProvider;
}

export async function askConcierge(message, context) {
  return provider.respond({message, context});
}
