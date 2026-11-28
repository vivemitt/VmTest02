/**
 * Employee 360 — mock dataset (fictional).
 *
 * Everything in this file is illustrative sample data for the fictional
 * employee "Alex Morgan" at the fictional company "Northwind Labs".
 * It is consumed ONLY through src/lux/services/*, never by UI components
 * directly, so each collection can be swapped for a ServiceNow source later.
 *
 * Dates are expressed as day offsets from "today" (`dueOffset`, `dateOffset`)
 * and resolved by the service layer at fetch time.
 */

export const COMPANY = {name: 'Northwind Labs', campus: 'Riverside Campus'};

export const EMPLOYEE = {
  id: 'E-10428',
  firstName: 'Alex',
  lastName: 'Morgan',
  name: 'Alex Morgan',
  initials: 'AM',
  designation: 'Senior Product Manager',
  department: 'Digital Products',
  manager: {id: 'p-priya', name: 'Priya Raman', title: 'Director, Digital Products'},
  location: {building: 'A', floor: 3, desk: 'A3-D12', label: 'Building A · Floor 3'},
  joinDate: '2022-03-14',
  email: 'alex.morgan@northwind.example',
  phone: '+1 (555) 014-2290',
  employeeType: 'Full-time',
  timezone: 'Eastern Time (ET)',
  // Sensitive fields: only ever surfaced behind an explicit reveal control.
  sensitive: {
    employeeNumber: '0010428',
    bankLast4: '4821',
    annualBase: 148500,
    currency: 'USD'
  }
};

export const LEAVE = {
  totalAnnual: 24,
  available: 18,
  breakdown: [
    {type: 'Annual leave', available: 14, total: 18},
    {type: 'Sick leave', available: 3, total: 5},
    {type: 'Personal day', available: 1, total: 1}
  ],
  upcoming: {label: 'Winter break', dateOffset: 26, days: 3}
};

export const LEARNING = {
  progress: 68,
  hoursThisQuarter: 14,
  inProgress: [
    {id: 'lc-1', title: 'Product Strategy Masterclass', progress: 80},
    {id: 'lc-2', title: 'Inclusive Leadership', progress: 45},
    {id: 'lc-3', title: 'Data Privacy Essentials (mandatory)', progress: 60}
  ]
};

export const GOALS = {
  total: 5,
  onTrack: 3,
  items: [
    {title: 'Launch mobile self-service v2', status: 'on-track', progress: 72},
    {title: 'Raise portal CSAT to 4.6', status: 'on-track', progress: 64},
    {title: 'Mentor two associate PMs', status: 'on-track', progress: 50},
    {title: 'Reduce request backlog by 30%', status: 'at-risk', progress: 35},
    {title: 'Complete leadership certification', status: 'not-started', progress: 0}
  ]
};

export const MILESTONES = [
  {id: 'm-1', label: 'Annual review', dateOffset: 9, icon: 'target'},
  {id: 'm-2', label: 'Benefits enrollment closes', dateOffset: 3, icon: 'heart'},
  {id: 'm-3', label: '5-year work anniversary', dateOffset: 107, icon: 'star'}
];

export const BENEFITS = {
  enrollmentWindowCloses: 3,
  plans: [
    {kind: 'Medical', name: 'Northwind PPO Plus', coverage: 'Employee + Spouse'},
    {kind: 'Dental', name: 'Smile Advantage', coverage: 'Employee + Spouse'},
    {kind: 'Vision', name: 'ClearView Basic', coverage: 'Employee'},
    {kind: 'Retirement', name: '401(k) match', coverage: '6% contribution'}
  ]
};

/**
 * Work items. `type`: task | request | approval.
 * `needsAction` marks the item as a "Pending action" for Alex.
 * `stage` indexes into `stages` for the progression visual.
 */
export const WORK_ITEMS = [
  {
    id: 'TASK0019284',
    type: 'task',
    title: 'Complete annual goal update',
    description: 'Update progress on your five FY goals before the annual review cycle locks.',
    priority: 'high',
    dueOffset: 0,
    status: 'due',
    needsAction: true,
    action: 'update-goals',
    stages: ['Assigned', 'In progress', 'Submitted', 'Manager review'],
    stage: 1,
    owner: 'Performance & Talent',
    timeline: [
      {label: 'Goal cycle opened by HR', offset: -12, by: 'Performance & Talent'},
      {label: 'Reminder sent', offset: -2, by: 'System'},
      {label: 'Due date', offset: 0, by: 'Policy'}
    ]
  },
  {
    id: 'TASK0019311',
    type: 'task',
    title: 'Complete Data Privacy Essentials',
    description: 'Mandatory annual compliance course. About 25 minutes remaining.',
    priority: 'high',
    dueOffset: 4,
    status: 'in-progress',
    needsAction: false,
    action: 'resume-course',
    stages: ['Assigned', 'Started', 'Assessment', 'Completed'],
    stage: 1,
    owner: 'Learning & Compliance',
    timeline: [
      {label: 'Course assigned', offset: -20, by: 'Learning & Compliance'},
      {label: 'Module 3 of 5 completed', offset: -3, by: 'Alex Morgan'}
    ]
  },
  {
    id: 'TASK0019340',
    type: 'task',
    title: 'Review Q4 roadmap draft',
    description: 'Provide written feedback on the Digital Products Q4 roadmap draft.',
    priority: 'medium',
    dueOffset: 2,
    status: 'open',
    needsAction: false,
    action: 'open',
    stages: ['Assigned', 'In progress', 'Done'],
    stage: 0,
    owner: 'Priya Raman',
    timeline: [{label: 'Assigned by Priya Raman', offset: -1, by: 'Priya Raman'}]
  },
  {
    id: 'TASK0019352',
    type: 'task',
    title: 'Confirm emergency contact details',
    description: 'Annual verification of your emergency contacts on file.',
    priority: 'low',
    dueOffset: 10,
    status: 'open',
    needsAction: false,
    action: 'open',
    stages: ['Assigned', 'Confirmed'],
    stage: 0,
    owner: 'HR Operations',
    timeline: [{label: 'Verification requested', offset: -4, by: 'HR Operations'}]
  },
  {
    id: 'TASK0019367',
    type: 'task',
    title: 'Benefits enrollment',
    description: 'Open enrollment closes soon. Confirm or change your 2027 elections.',
    priority: 'high',
    dueOffset: 3,
    status: 'action-required',
    needsAction: true,
    action: 'enroll',
    stages: ['Window open', 'Elections made', 'Confirmed'],
    stage: 0,
    owner: 'Total Rewards',
    timeline: [
      {label: 'Open enrollment started', offset: -14, by: 'Total Rewards'},
      {label: 'Reminder: 3 days left', offset: 0, by: 'System'}
    ]
  },
  {
    id: 'RITM0041877',
    type: 'request',
    title: 'Laptop replacement request',
    description: '16" developer laptop replacing an end-of-life device. Shipping to Building A.',
    priority: 'medium',
    dueOffset: 5,
    status: 'in-progress',
    needsAction: false,
    action: 'track',
    stages: ['Submitted', 'Approved', 'Fulfilling', 'Shipped', 'Delivered'],
    stage: 2,
    owner: 'IT Hardware Services',
    timeline: [
      {label: 'Request submitted', offset: -6, by: 'Alex Morgan'},
      {label: 'Approved by Priya Raman', offset: -5, by: 'Priya Raman'},
      {label: 'Device allocated from stock', offset: -1, by: 'IT Hardware Services'}
    ]
  },
  {
    id: 'HRC0008812',
    type: 'request',
    title: 'Employment verification letter',
    description: 'Letter for a mortgage application, addressed to the lender.',
    priority: 'low',
    dueOffset: 1,
    status: 'in-progress',
    needsAction: false,
    action: 'track',
    stages: ['Submitted', 'In review', 'Ready'],
    stage: 1,
    owner: 'HR Operations',
    timeline: [
      {label: 'Case opened', offset: -2, by: 'Alex Morgan'},
      {label: 'Assigned to HR specialist', offset: -1, by: 'HR Operations'}
    ]
  },
  {
    id: 'RITM0041902',
    type: 'request',
    title: 'Design tool license',
    description: 'Access to the team prototyping tool. Waiting for your cost-center confirmation.',
    priority: 'medium',
    dueOffset: 2,
    status: 'action-required',
    needsAction: true,
    action: 'provide-info',
    stages: ['Submitted', 'Info needed', 'Provisioning', 'Granted'],
    stage: 1,
    owner: 'Software Licensing',
    timeline: [
      {label: 'Request submitted', offset: -3, by: 'Alex Morgan'},
      {label: 'Cost center confirmation requested', offset: -1, by: 'Software Licensing'}
    ]
  },
  {
    id: 'APRV0007731',
    type: 'approval',
    title: 'Leave approval — Jordan Lee',
    description: 'Annual leave, 3 days. Team coverage confirmed by Mia Chen.',
    priority: 'medium',
    dueOffset: 1,
    status: 'pending',
    needsAction: true,
    action: 'approve',
    requester: 'Jordan Lee',
    stages: ['Requested', 'Manager approval', 'Approved'],
    stage: 1,
    owner: 'Jordan Lee',
    timeline: [
      {label: 'Leave requested', offset: -1, by: 'Jordan Lee'},
      {label: 'Awaiting your approval', offset: 0, by: 'System'}
    ]
  },
  {
    id: 'APRV0007745',
    type: 'approval',
    title: 'Expense report — Team offsite',
    description: '$1,240.00 for venue and catering, submitted by Sam Okafor.',
    priority: 'low',
    dueOffset: 3,
    status: 'pending',
    needsAction: false,
    action: 'approve',
    requester: 'Sam Okafor',
    stages: ['Submitted', 'Manager approval', 'Finance', 'Reimbursed'],
    stage: 1,
    owner: 'Sam Okafor',
    timeline: [{label: 'Expense submitted', offset: -2, by: 'Sam Okafor'}]
  },
  {
    id: 'TASK0018840',
    type: 'task',
    title: 'New employee onboarding',
    description: 'All onboarding checklist items completed. Welcome aboard!',
    priority: 'low',
    dueOffset: -30,
    status: 'completed',
    needsAction: false,
    action: 'open',
    stages: ['Assigned', 'In progress', 'Completed'],
    stage: 2,
    owner: 'People Experience',
    timeline: [{label: 'Checklist completed', offset: -30, by: 'Alex Morgan'}]
  },
  {
    id: 'RITM0040111',
    type: 'request',
    title: 'Ergonomic chair',
    description: 'Delivered to desk A3-D12.',
    priority: 'low',
    dueOffset: -9,
    status: 'completed',
    needsAction: false,
    action: 'open',
    stages: ['Submitted', 'Approved', 'Delivered'],
    stage: 2,
    owner: 'Workplace Services',
    timeline: [{label: 'Delivered', offset: -9, by: 'Workplace Services'}]
  }
];

export const NOTIFICATIONS = [
  {
    id: 'n-1',
    kind: 'task',
    title: 'Annual goal update is due today',
    body: 'Finish your goal update to stay on track for the review cycle.',
    minutesAgo: 25,
    unread: true,
    target: {type: 'work', id: 'TASK0019284'}
  },
  {
    id: 'n-2',
    kind: 'approval',
    title: 'Jordan Lee requested leave',
    body: 'Annual leave, 3 days. Your approval is needed.',
    minutesAgo: 70,
    unread: true,
    target: {type: 'work', id: 'APRV0007731'}
  },
  {
    id: 'n-3',
    kind: 'request',
    title: 'Laptop allocated from stock',
    body: 'RITM0041877 moved to Fulfilling.',
    minutesAgo: 180,
    unread: true,
    target: {type: 'work', id: 'RITM0041877'}
  },
  {
    id: 'n-4',
    kind: 'policy',
    title: 'Travel policy updated',
    body: 'New per-diem rates take effect next month.',
    minutesAgo: 60 * 26,
    unread: true,
    target: {type: 'policy', id: 'KB0010044'}
  },
  {
    id: 'n-5',
    kind: 'event',
    title: 'Innovation Week starts soon',
    body: 'Registration for hack sessions is open.',
    minutesAgo: 60 * 30,
    unread: false,
    target: {type: 'event', id: 'ev-1'}
  },
  {
    id: 'n-6',
    kind: 'workplace',
    title: 'Room Orion booked for your design review',
    body: 'Building A, Floor 2 · Today 10:00.',
    minutesAgo: 60 * 48,
    unread: false,
    target: {type: 'place', id: 'A2-T1'}
  }
];

export const TODAY_AGENDA = [
  {
    id: 'ag-1',
    time: '10:00',
    title: 'Design review',
    detail: 'Meeting Room Orion · Building A, Floor 2',
    kind: 'meeting',
    target: {type: 'route', id: 'A2-T1'}
  },
  {
    id: 'ag-2',
    time: '13:30',
    title: 'Annual goal update due',
    detail: 'Performance & Talent',
    kind: 'task',
    target: {type: 'work', id: 'TASK0019284'}
  },
  {
    id: 'ag-3',
    time: '16:30',
    title: '1:1 with Priya Raman',
    detail: 'Virtual · Video meeting',
    kind: 'meeting',
    target: {type: 'person', id: 'p-priya'}
  }
];

export const WORKPLACE_BRIEF = {
  site: 'Riverside Campus · Building A',
  temperature: 21,
  condition: 'Clear morning',
  occupancy: 62,
  freeDesks: 47,
  freeRooms: 9,
  cafeteriaSpecial: 'Roasted squash grain bowl',
  shuttle: 'Next shuttle in 12 min'
};

/** Recommendations with rationale. */
export const RECOMMENDATIONS = [
  {
    id: 'rec-1',
    category: 'Performance',
    title: 'Submit your annual goals',
    description: 'Two goals still need a progress update.',
    rationale: 'Recommended because your annual review is approaching.',
    tone: 'violet',
    icon: 'target',
    cta: 'Update goals',
    target: {type: 'work', id: 'TASK0019284'}
  },
  {
    id: 'rec-2',
    category: 'Benefits',
    title: 'Review your 2027 benefits',
    description: 'Compare plans and confirm elections before the window closes.',
    rationale: 'Recommended because enrollment closes in 3 days.',
    tone: 'teal',
    icon: 'heart',
    cta: 'Review benefits',
    target: {type: 'service', id: 'benefits-enrollment'}
  },
  {
    id: 'rec-3',
    category: 'Compliance',
    title: 'Complete mandatory training',
    description: 'Data Privacy Essentials — about 25 minutes left.',
    rationale: 'Recommended because it is due within a week.',
    tone: 'amber',
    icon: 'shield',
    cta: 'Resume course',
    target: {type: 'work', id: 'TASK0019311'}
  },
  {
    id: 'rec-4',
    category: 'Learning',
    title: 'Explore AI for Product Leaders',
    description: 'A 4-week cohort starting next month. 12 seats left.',
    rationale: 'Recommended because of your career pathway: Group PM.',
    tone: 'pink',
    icon: 'graduation-cap',
    cta: 'View program',
    target: {type: 'service', id: 'training-registration'}
  },
  {
    id: 'rec-5',
    category: 'Policy',
    title: 'Read the updated travel policy',
    description: 'New per-diem rates and booking rules.',
    rationale: 'Recommended because you have a trip next month.',
    tone: 'blue',
    icon: 'document',
    cta: 'Read summary',
    target: {type: 'policy', id: 'KB0010044'}
  },
  {
    id: 'rec-6',
    category: 'Workplace',
    title: 'Book your next meeting room',
    description: 'Your Thursday team sync has no room yet.',
    rationale: 'Recommended because 6 attendees are in Building A.',
    tone: 'indigo',
    icon: 'calendar',
    cta: 'Find a room',
    target: {type: 'place', id: 'A2-T3'}
  }
];

export const EVENTS = [
  {
    id: 'ev-1',
    title: 'Innovation Week: Hack the Workday',
    dateOffset: 6,
    time: '09:30 – 17:00',
    location: 'Building B · Maker Space',
    virtual: false,
    category: 'Innovation',
    tone: 'violet',
    icon: 'lightbulb',
    seats: 40,
    description: 'Five days of hack sessions, demos and lightning talks. Teams of 3–5.'
  },
  {
    id: 'ev-2',
    title: 'Town Hall: FY27 Vision',
    dateOffset: 2,
    time: '15:00 – 16:00',
    location: 'Virtual',
    virtual: true,
    category: 'Company',
    tone: 'indigo',
    icon: 'megaphone',
    seats: 0,
    description: 'Leadership shares priorities for the next fiscal year, followed by live Q&A.'
  },
  {
    id: 'ev-3',
    title: 'Wellbeing Wednesday: Mindful Breaks',
    dateOffset: 5,
    time: '12:15 – 12:45',
    location: 'Building A · Wellness Room',
    virtual: false,
    category: 'Wellbeing',
    tone: 'teal',
    icon: 'heart',
    seats: 18,
    description: 'A guided 30-minute session to reset your focus mid-week.'
  },
  {
    id: 'ev-4',
    title: 'Women in Product Meetup',
    dateOffset: 9,
    time: '17:30 – 19:00',
    location: 'Building A · Spark Lounge',
    virtual: false,
    category: 'Community',
    tone: 'pink',
    icon: 'user-group',
    seats: 60,
    description: 'Panel conversation and networking with product leaders.'
  },
  {
    id: 'ev-5',
    title: 'Volunteer Day: River Cleanup',
    dateOffset: 14,
    time: '08:00 – 12:00',
    location: 'Riverside Park',
    virtual: false,
    category: 'Giving',
    tone: 'amber',
    icon: 'sun',
    seats: 80,
    description: 'Join colleagues for a morning of giving back to the community.'
  }
];

export const ANNOUNCEMENTS = [
  {
    id: 'an-1',
    title: 'Hybrid work guidelines refreshed',
    summary: 'Anchor days move to Tuesday and Wednesday from January.',
    dateOffset: -1,
    tag: 'Policy'
  },
  {
    id: 'an-2',
    title: 'Building B cafeteria renovation complete',
    summary: 'New salad bar and extended hours until 19:00.',
    dateOffset: -3,
    tag: 'Workplace'
  },
  {
    id: 'an-3',
    title: 'Pulse survey results are in',
    summary: 'Engagement up 6 points. Thank you for sharing your voice.',
    dateOffset: -5,
    tag: 'Culture'
  }
];

export const CAMPAIGNS = [
  {
    id: 'cp-1',
    kind: 'learning',
    title: 'December Learning Sprint',
    body: 'Earn a badge for 5 learning hours this month.',
    progress: 60,
    cta: 'Continue sprint'
  },
  {
    id: 'cp-2',
    kind: 'survey',
    title: 'Quarterly pulse survey',
    body: '3 questions · about 1 minute · anonymous',
    progress: 0,
    cta: 'Take survey'
  }
];

export const COMMUNITIES = [
  {id: 'cm-1', name: 'Product Guild', members: 214, joined: true},
  {id: 'cm-2', name: 'Run Club', members: 87, joined: false},
  {id: 'cm-3', name: 'Pride Network', members: 156, joined: false},
  {id: 'cm-4', name: 'Green Team', members: 98, joined: false},
  {id: 'cm-5', name: 'Parents @ Northwind', members: 132, joined: false}
];

export const RECOGNITION_CATEGORIES = [
  {id: 'teamwork', label: 'Teamwork', icon: 'user-group'},
  {id: 'innovation', label: 'Innovation', icon: 'lightbulb'},
  {id: 'customer', label: 'Customer focus', icon: 'heart'},
  {id: 'leadership', label: 'Leadership', icon: 'star'}
];

export const RECOGNITIONS = [
  {
    id: 'rc-1',
    from: 'Mia Chen',
    to: 'Jordan Lee',
    category: 'teamwork',
    message: 'Jumped in to cover the release on short notice. Huge help!',
    minutesAgo: 120
  },
  {
    id: 'rc-2',
    from: 'Priya Raman',
    to: 'Alex Morgan',
    category: 'leadership',
    message: 'Fantastic job steering the self-service roadmap workshop.',
    minutesAgo: 60 * 24 * 2
  }
];

/** Knowledge / policy articles (illustrative KB numbers). */
export const POLICIES = [
  {
    id: 'KB0010021',
    title: 'Parental Leave Policy',
    category: 'HR Policy',
    version: '4.2',
    effective: 'Effective 1 January 2026',
    summary: [
      'Up to 20 weeks of fully paid leave for birthing parents.',
      'Up to 16 weeks of fully paid leave for non-birthing and adoptive parents.',
      'Leave can be taken within 12 months of birth or placement, in up to 3 blocks.',
      'A phased return of 4 weeks at 80% hours with full pay is available.'
    ],
    keywords: ['parental', 'maternity', 'paternity', 'adoption', 'baby', 'parent']
  },
  {
    id: 'KB0010044',
    title: 'Global Travel & Expense Policy',
    category: 'Finance Policy',
    version: '7.0',
    effective: 'Effective next month',
    summary: [
      'Economy class for flights under 6 hours; premium economy above 6 hours.',
      'Per-diem rates updated for 42 cities.',
      'Book through the approved travel tool at least 14 days ahead when possible.',
      'Submit receipts within 30 days of returning.'
    ],
    keywords: ['travel', 'expense', 'per diem', 'trip', 'flight', 'hotel']
  },
  {
    id: 'KB0010057',
    title: 'Hybrid Work Guidelines',
    category: 'Workplace Policy',
    version: '3.1',
    effective: 'Effective 1 January 2027',
    summary: [
      'Anchor days are Tuesday and Wednesday for in-office collaboration.',
      'Book desks up to 14 days ahead through Employee 360.',
      'Up to 4 weeks of work-from-anywhere per year with manager approval.'
    ],
    keywords: ['hybrid', 'remote', 'wfh', 'work from home', 'office']
  },
  {
    id: 'KB0010063',
    title: 'Leave & Time-Off Policy',
    category: 'HR Policy',
    version: '5.4',
    effective: 'Effective 1 April 2026',
    summary: [
      '24 days of annual leave per year, accrued monthly.',
      'Up to 5 unused days carry over into Q1 of the next year.',
      'Sick leave does not require documentation for absences under 3 days.'
    ],
    keywords: ['leave', 'pto', 'vacation', 'time off', 'holiday', 'sick']
  }
];

/** People directory (fictional). `shareLocation` respects privacy settings. */
export const PEOPLE = [
  {
    id: 'p-sarah',
    name: 'Sarah Johnson',
    initials: 'SJ',
    title: 'Product Design Lead',
    department: 'Experience Design',
    location: {building: 'B', floor: 3, desk: 'B3-D07'},
    shareLocation: true,
    status: 'In office',
    email: 'sarah.johnson@northwind.example',
    tone: ['--e360-pink', '--e360-orange']
  },
  {
    id: 'p-priya',
    name: 'Priya Raman',
    initials: 'PR',
    title: 'Director, Digital Products',
    department: 'Digital Products',
    location: {building: 'A', floor: 3, desk: 'A3-D02'},
    shareLocation: true,
    status: 'In office',
    email: 'priya.raman@northwind.example',
    tone: ['--e360-teal', '--e360-cyan']
  },
  {
    id: 'p-jordan',
    name: 'Jordan Lee',
    initials: 'JL',
    title: 'Product Manager',
    department: 'Digital Products',
    location: {building: 'A', floor: 3, desk: 'A3-D15'},
    shareLocation: true,
    status: 'Working remotely',
    email: 'jordan.lee@northwind.example',
    tone: ['--e360-blue', '--e360-sky']
  },
  {
    id: 'p-mia',
    name: 'Mia Chen',
    initials: 'MC',
    title: 'Engineering Manager',
    department: 'Platform Engineering',
    location: {building: 'A', floor: 2, desk: 'A2-D21'},
    shareLocation: true,
    status: 'In office',
    email: 'mia.chen@northwind.example',
    tone: ['--e360-violet-500', '--e360-purple-400']
  },
  {
    id: 'p-sam',
    name: 'Sam Okafor',
    initials: 'SO',
    title: 'Associate Product Manager',
    department: 'Digital Products',
    location: {building: 'A', floor: 3, desk: 'A3-D09'},
    shareLocation: true,
    status: 'In office',
    email: 'sam.okafor@northwind.example',
    tone: ['--e360-amber-500', '--e360-orange']
  },
  {
    id: 'p-lucas',
    name: 'Lucas Ferreira',
    initials: 'LF',
    title: 'Data Scientist',
    department: 'Insights & Analytics',
    location: {building: 'B', floor: 2, desk: 'B2-D11'},
    shareLocation: false,
    status: 'In office',
    email: 'lucas.ferreira@northwind.example',
    tone: ['--e360-emerald', '--e360-teal']
  },
  {
    id: 'p-elena',
    name: 'Elena Petrova',
    initials: 'EP',
    title: 'HR Business Partner',
    department: 'People Experience',
    location: {building: 'B', floor: 1, desk: 'B1-D04'},
    shareLocation: true,
    status: 'In office',
    email: 'elena.petrova@northwind.example',
    tone: ['--e360-rose', '--e360-pink']
  },
  {
    id: 'p-noah',
    name: 'Noah Williams',
    initials: 'NW',
    title: 'IT Service Desk Lead',
    department: 'IT Services',
    location: {building: 'A', floor: 1, desk: 'A1-D03'},
    shareLocation: true,
    status: 'In office',
    email: 'noah.williams@northwind.example',
    tone: ['--e360-slate', '--e360-blue']
  },
  {
    id: 'p-aisha',
    name: 'Aisha Khan',
    initials: 'AK',
    title: 'UX Researcher',
    department: 'Experience Design',
    location: {building: 'B', floor: 3, desk: 'B3-D12'},
    shareLocation: true,
    status: 'In office',
    email: 'aisha.khan@northwind.example',
    tone: ['--e360-indigo-600', '--e360-sky']
  }
];

export const TEAM_IDS = ['p-priya', 'p-jordan', 'p-sam', 'p-mia', 'p-sarah'];

/** Service catalog organised by category. */
export const SERVICE_CATEGORIES = [
  {
    id: 'pay',
    title: 'Pay & Benefits',
    description: 'Payslips, compensation, tax documents and benefits.',
    icon: 'currency',
    tone: 'teal'
  },
  {
    id: 'time',
    title: 'Time & Attendance',
    description: 'Leave, balances, attendance and holidays.',
    icon: 'calendar-days',
    tone: 'violet'
  },
  {
    id: 'hr',
    title: 'HR Services',
    description: 'Personal details, letters, inquiries and policies.',
    icon: 'id',
    tone: 'pink'
  },
  {
    id: 'it',
    title: 'IT & Equipment',
    description: 'Devices, software access and technical support.',
    icon: 'laptop',
    tone: 'blue'
  },
  {
    id: 'career',
    title: 'Career & Learning',
    description: 'Courses, training, development and goals.',
    icon: 'graduation-cap',
    tone: 'amber'
  },
  {
    id: 'workplace',
    title: 'Workplace Services',
    description: 'Desks, rooms, amenities and facilities.',
    icon: 'building',
    tone: 'indigo'
  }
];

/**
 * Services. `kind`:
 *  - form: opens a validated request form (fields)
 *  - info: opens an information view (view id)
 *  - map:  jumps to the workplace navigator (mapIntent)
 */
export const SERVICES = [
  // Pay & Benefits
  {id: 'payslips', category: 'pay', title: 'Payslips', description: 'View and download your recent payslips.', kind: 'info', view: 'payslips', popular: true},
  {id: 'compensation', category: 'pay', title: 'Compensation information', description: 'Base pay, bonus target and equity overview.', kind: 'info', view: 'compensation'},
  {id: 'tax-documents', category: 'pay', title: 'Tax documents', description: 'Year-end tax forms and withholding details.', kind: 'info', view: 'tax'},
  {id: 'benefits-enrollment', category: 'pay', title: 'Benefits enrollment', description: 'Confirm or change your 2027 benefit elections.', kind: 'info', view: 'benefits', popular: true},
  {id: 'reimbursement', category: 'pay', title: 'Reimbursement request', description: 'Claim approved work-related expenses.', kind: 'form', fields: 'reimbursement'},
  {id: 'bank-details', category: 'pay', title: 'Update bank details', description: 'Change the account your salary is paid into.', kind: 'form', fields: 'bank'},
  // Time
  {id: 'apply-leave', category: 'time', title: 'Apply for leave', description: 'Request annual, sick or personal leave.', kind: 'form', fields: 'leave', popular: true},
  {id: 'leave-balance', category: 'time', title: 'Leave balance', description: 'See your available days by leave type.', kind: 'info', view: 'leave'},
  {id: 'attendance', category: 'time', title: 'Attendance', description: 'Your in-office days and anchor-day attendance.', kind: 'info', view: 'attendance'},
  {id: 'holiday-calendar', category: 'time', title: 'Holiday calendar', description: 'Company holidays for your region.', kind: 'info', view: 'holidays'},
  // HR
  {id: 'info-change', category: 'hr', title: 'Employee information change', description: 'Update your name, address or emergency contacts.', kind: 'form', fields: 'infoChange'},
  {id: 'employment-letter', category: 'hr', title: 'Employment letters', description: 'Verification, visa and address letters.', kind: 'form', fields: 'letter', popular: true},
  {id: 'hr-inquiry', category: 'hr', title: 'General HR inquiry', description: 'Ask HR a question about anything people-related.', kind: 'form', fields: 'inquiry'},
  {id: 'policy-clarification', category: 'hr', title: 'Policy clarification', description: 'Get help interpreting a company policy.', kind: 'form', fields: 'policyQuestion'},
  // IT
  {id: 'request-laptop', category: 'it', title: 'Request laptop', description: 'New or replacement laptop from the standard catalog.', kind: 'form', fields: 'laptop'},
  {id: 'software-access', category: 'it', title: 'Software access', description: 'Request licenses for approved applications.', kind: 'form', fields: 'software', popular: true},
  {id: 'report-issue', category: 'it', title: 'Report technical issue', description: 'Something broken? Tell IT and track the fix.', kind: 'form', fields: 'issue'},
  {id: 'track-it', category: 'it', title: 'Track IT tickets', description: 'See the status of your open IT requests.', kind: 'info', view: 'itTickets'},
  // Career
  {id: 'learning-catalog', category: 'career', title: 'Learning catalog', description: 'Browse 1,200+ courses and learning paths.', kind: 'info', view: 'learning'},
  {id: 'training-registration', category: 'career', title: 'Training registration', description: 'Register for instructor-led programs.', kind: 'form', fields: 'training', popular: true},
  {id: 'career-development', category: 'career', title: 'Career development', description: 'Explore pathways and book a career conversation.', kind: 'info', view: 'career'},
  {id: 'performance-goals', category: 'career', title: 'Performance goals', description: 'Review and update your goals.', kind: 'info', view: 'goals'},
  // Workplace
  {id: 'find-desk', category: 'workplace', title: 'Find a desk', description: 'See free desks on the interactive floor map.', kind: 'map', mapIntent: {type: 'desks', building: 'A', floor: 2}, popular: true},
  {id: 'book-room', category: 'workplace', title: 'Book a meeting room', description: 'Find available rooms and book instantly.', kind: 'map', mapIntent: {type: 'rooms', building: 'A', floor: 2}},
  {id: 'amenities', category: 'workplace', title: 'Office amenities', description: 'Cafeteria, wellness rooms and quiet zones.', kind: 'map', mapIntent: {type: 'amenity', id: 'A1-B4'}},
  {id: 'facilities-request', category: 'workplace', title: 'Facilities request', description: 'Report a facilities issue or request a service.', kind: 'form', fields: 'facilities'}
];

export const PAYSLIPS = [
  {id: 'ps-11', period: 'November 2026', payDateOffset: -2},
  {id: 'ps-10', period: 'October 2026', payDateOffset: -32},
  {id: 'ps-09', period: 'September 2026', payDateOffset: -63}
];

export const HOLIDAYS = [
  {name: 'Christmas Day', dateOffset: 28},
  {name: 'Company Wellness Day', dateOffset: 31},
  {name: "New Year's Day", dateOffset: 35},
  {name: 'Martin Luther King Jr. Day', dateOffset: 53}
];

export const CONCIERGE_SUGGESTIONS = [
  'How many leaves do I have?',
  'I need to update my bank account.',
  'Where is meeting room Orion?',
  'What is the parental leave policy?',
  'Find Sarah Johnson',
  'When is the cafeteria open?'
];
