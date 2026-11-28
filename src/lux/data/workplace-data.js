/**
 * Fictional campus model for the Digital Workplace Navigator.
 *
 * Two buildings (A, B) × three floors. Every floor shares the same structural
 * grid (slots) on a 1000 × 600 plan so route-finding stays simple: a single
 * east–west corridor spine at y = 300 connects every door, the elevator core
 * and both emergency exits. Slots are then assigned a purpose per floor.
 *
 * In a ServiceNow integration these records would map to Workplace Service
 * Delivery spaces (building → floor → area/space) and reservable units.
 */

export const PLAN = {width: 1000, height: 600, corridorY: 300};

/** Structural slots (x, y, w, h) and the side their door opens onto. */
const SLOTS = {
  T1: {x: 40, y: 40, w: 190, h: 225, door: 'bottom'},
  T2: {x: 240, y: 40, w: 190, h: 225, door: 'bottom'},
  T3: {x: 570, y: 40, w: 190, h: 225, door: 'bottom'},
  T4: {x: 770, y: 40, w: 190, h: 225, door: 'bottom'},
  B1: {x: 40, y: 335, w: 260, h: 225, door: 'top'},
  B2: {x: 310, y: 335, w: 160, h: 225, door: 'top'},
  B3: {x: 480, y: 335, w: 160, h: 225, door: 'top'},
  B4: {x: 650, y: 335, w: 310, h: 225, door: 'top'}
};

const CORE = {
  STR: {x: 440, y: 40, w: 60, h: 95, door: 'bottom', type: 'stairs', name: 'Stairs'},
  ELV: {x: 440, y: 145, w: 60, h: 120, door: 'bottom', type: 'elevator', name: 'Elevators'},
  WC: {x: 508, y: 40, w: 54, h: 225, door: 'bottom', type: 'restroom', name: 'Restrooms'}
};

export const ZONE_TYPES = {
  reception: {label: 'Reception', color: '--e360-teal', icon: 'user-group'},
  meeting: {label: 'Meeting room', color: '--e360-indigo-600', icon: 'video-chat', bookable: true},
  conference: {label: 'Conference room', color: '--e360-violet-500', icon: 'megaphone', bookable: true},
  cafeteria: {label: 'Cafeteria', color: '--e360-amber-500', icon: 'food'},
  wellness: {label: 'Wellness room', color: '--e360-emerald', icon: 'heart'},
  collab: {label: 'Collaboration area', color: '--e360-pink', icon: 'lightbulb'},
  quiet: {label: 'Quiet zone', color: '--e360-sky', icon: 'headset'},
  workspace: {label: 'Open workspace', color: '--e360-lavender-300', icon: 'desk'},
  restroom: {label: 'Restrooms', color: '--e360-slate', icon: 'restroom'},
  elevator: {label: 'Elevators', color: '--e360-slate', icon: 'elevator'},
  stairs: {label: 'Stairs', color: '--e360-slate', icon: 'stairs'},
  exit: {label: 'Emergency exit', color: '--e360-danger', icon: 'arrow-exit-right'}
};

const MEETING_FACILITIES = ['Display screen', 'Video conferencing', 'Whiteboard'];
const CONF_FACILITIES = ['Dual displays', 'Video conferencing', 'Ceiling mics', 'Whiteboard wall'];

/** Purpose of each slot per floor: [type, name, extra]. */
const FLOOR_PROGRAM = {
  A1: {
    T1: ['reception', 'Reception A', {hours: '07:30 – 19:00', detail: 'Visitor check-in, badges and parcel pickup.'}],
    T2: ['meeting', 'Nova', {capacity: 6, availability: 'available'}],
    T3: ['wellness', 'Wellness Room', {hours: '07:00 – 20:00', detail: 'Quiet recovery space with soft lighting and a recliner.'}],
    T4: ['meeting', 'Atlas', {capacity: 8, availability: 'busy', availabilityNote: 'In use until 11:30'}],
    B1: ['workspace', 'Open Workspace A1'],
    B2: ['quiet', 'Quiet Zone', {detail: 'Phone-free focus seating.'}],
    B3: ['collab', 'Collab Hub', {detail: 'Writable walls and soft seating for 10.'}],
    B4: ['cafeteria', 'The Commons', {hours: '07:30 – 15:00 (hot food 11:30 – 14:00)', detail: 'Main cafeteria with salad bar, grill and barista.'}]
  },
  A2: {
    T1: ['meeting', 'Orion', {capacity: 10, availability: 'available', availabilityNote: 'Free now · next booking 10:00', bookings: [{start: '10:00', end: '11:00', title: 'Design review'}]}],
    T2: ['meeting', 'Lyra', {capacity: 4, availability: 'soon', availabilityNote: 'Free from 11:00', bookings: [{start: '09:00', end: '11:00', title: 'Sprint planning'}]}],
    T3: ['conference', 'Andromeda', {capacity: 16, availability: 'available', availabilityNote: 'Free all morning', bookings: [{start: '14:00', end: '15:30', title: 'Quarterly business review'}]}],
    T4: ['quiet', 'Focus Booths', {detail: 'Six single-person booths.'}],
    B1: ['workspace', 'Open Workspace A2 West'],
    B2: ['collab', 'Spark Lounge', {detail: 'Event space for up to 60 people.'}],
    B3: ['quiet', 'Phone Booths', {detail: 'Acoustic booths for calls.'}],
    B4: ['workspace', 'Open Workspace A2 East']
  },
  A3: {
    T1: ['conference', 'Polaris', {capacity: 20, availability: 'busy', availabilityNote: 'In use until 12:00', bookings: [{start: '09:00', end: '12:00', title: 'Leadership offsite'}]}],
    T2: ['meeting', 'Vega', {capacity: 6, availability: 'available', availabilityNote: 'Free now'}],
    T3: ['meeting', 'Sirius', {capacity: 8, availability: 'available', availabilityNote: 'Free now · next booking 15:00', bookings: [{start: '15:00', end: '16:00', title: 'Customer interview'}]}],
    T4: ['collab', 'Huddle Corner', {detail: 'Stand-up space with a large display.'}],
    B1: ['workspace', 'Digital Products West'],
    B2: ['quiet', 'Focus Library', {detail: 'Silent zone with 14 seats.'}],
    B3: ['wellness', 'Wellness Pod', {hours: '07:00 – 20:00', detail: 'Bookable rest and prayer space.'}],
    B4: ['workspace', 'Digital Products East']
  },
  B1: {
    T1: ['reception', 'Reception B', {hours: '08:00 – 18:00', detail: 'Visitor check-in and IT walk-up bar.'}],
    T2: ['meeting', 'Comet', {capacity: 6, availability: 'available', availabilityNote: 'Free now'}],
    T3: ['cafeteria', 'Bean Bar', {hours: '07:00 – 19:00', detail: 'Coffee bar, pastries and grab-and-go lunch.'}],
    T4: ['collab', 'Maker Space', {detail: 'Prototyping lab, 3D printers and hack tables.'}],
    B1: ['workspace', 'Open Workspace B1'],
    B2: ['wellness', 'Family Room', {hours: '07:00 – 20:00', detail: 'Private room for nursing parents.'}],
    B3: ['quiet', 'Reading Room', {detail: 'Quiet seating with natural light.'}],
    B4: ['conference', 'Halley', {capacity: 14, availability: 'soon', availabilityNote: 'Free from 13:00', bookings: [{start: '09:30', end: '13:00', title: 'Vendor workshop'}]}]
  },
  B2: {
    T1: ['conference', 'Kepler', {capacity: 18, availability: 'available', availabilityNote: 'Free now'}],
    T2: ['meeting', 'Pulsar', {capacity: 6, availability: 'busy', availabilityNote: 'In use until 10:30', bookings: [{start: '09:00', end: '10:30', title: 'Data review'}]}],
    T3: ['meeting', 'Quasar', {capacity: 4, availability: 'available', availabilityNote: 'Free now'}],
    T4: ['quiet', 'Quiet Zone B2', {detail: 'Focus seating.'}],
    B1: ['workspace', 'Insights & Analytics'],
    B2: ['collab', 'Ideas Studio', {detail: 'Workshop room with sticky walls.'}],
    B3: ['wellness', 'Wellness Room B2', {hours: '07:00 – 20:00', detail: 'Rest and recovery space.'}],
    B4: ['workspace', 'Open Workspace B2 East']
  },
  B3: {
    T1: ['conference', 'Titan', {capacity: 12, availability: 'available', availabilityNote: 'Free now'}],
    T2: ['meeting', 'Europa', {capacity: 6, availability: 'available', availabilityNote: 'Free now · next booking 14:00', bookings: [{start: '14:00', end: '15:00', title: 'Design critique'}]}],
    T3: ['meeting', 'Io', {capacity: 4, availability: 'busy', availabilityNote: 'In use until 11:00', bookings: [{start: '09:30', end: '11:00', title: 'User testing'}]}],
    T4: ['collab', 'Design Studio', {detail: 'Pin-up walls and large-format printer.'}],
    B1: ['workspace', 'Experience Design'],
    B2: ['quiet', 'Quiet Zone B3', {detail: 'Focus seating.'}],
    B3: ['wellness', 'Wellness Room B3', {hours: '07:00 – 20:00', detail: 'Rest and recovery space.'}],
    B4: ['workspace', 'Open Workspace B3 East']
  }
};

/** Deterministic desk availability: free | occupied | reserved. */
function deskStatus(seed) {
  const r = (seed * 9301 + 49297) % 233280;
  const v = r / 233280;
  if (v < 0.42) return 'free';
  if (v < 0.84) return 'occupied';
  return 'reserved';
}

function buildDesks(floorKey, slot, startIndex) {
  const desks = [];
  const cols = 4;
  const rows = 3;
  const padX = 26;
  const padY = 42;
  const cellW = (slot.w - padX * 2) / cols;
  const cellH = (slot.h - padY - 22) / rows;
  let n = startIndex;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (desks.length >= 12) break;
      n += 1;
      const id = `${floorKey}-D${String(n).padStart(2, '0')}`;
      desks.push({
        id,
        x: Math.round(slot.x + padX + c * cellW + cellW / 2),
        y: Math.round(slot.y + padY + r * cellH + cellH / 2),
        status: deskStatus(n * 13 + floorKey.charCodeAt(0) + Number(floorKey[1]) * 7)
      });
    }
  }
  return desks;
}

function doorPoint(rect) {
  const cx = rect.x + rect.w / 2;
  return rect.door === 'bottom' ? {x: cx, y: rect.y + rect.h} : {x: cx, y: rect.y};
}

function buildFloor(building, floor) {
  const key = `${building}${floor}`;
  const program = FLOOR_PROGRAM[key];
  const spaces = [];
  let deskIndex = 0;
  const desks = [];

  Object.entries(SLOTS).forEach(([slotId, rect]) => {
    const [type, name, extra = {}] = program[slotId];
    const space = {
      id: `${key}-${slotId}`,
      building,
      floor,
      type,
      name,
      ...rect,
      doorPt: doorPoint(rect),
      facilities: type === 'meeting' ? MEETING_FACILITIES : type === 'conference' ? CONF_FACILITIES : [],
      bookings: [],
      ...extra
    };
    if (type === 'workspace') {
      const d = buildDesks(key, rect, deskIndex);
      deskIndex += d.length;
      d.forEach(desk => desks.push({...desk, spaceId: space.id, building, floor}));
    }
    spaces.push(space);
  });

  Object.entries(CORE).forEach(([coreId, c]) => {
    spaces.push({
      id: `${key}-${coreId}`,
      building,
      floor,
      ...c,
      doorPt: doorPoint(c),
      facilities: [],
      bookings: []
    });
  });

  spaces.push(
    {id: `${key}-EXW`, building, floor, type: 'exit', name: 'West exit', x: 16, y: 285, w: 20, h: 30, door: 'right', doorPt: {x: 40, y: 300}, facilities: [], bookings: []},
    {id: `${key}-EXE`, building, floor, type: 'exit', name: 'East exit', x: 964, y: 285, w: 20, h: 30, door: 'left', doorPt: {x: 960, y: 300}, facilities: [], bookings: []}
  );

  return {key, building, floor, spaces, desks};
}

export const BUILDINGS = [
  {id: 'A', name: 'Building A', subtitle: 'Headquarters · 3 floors', floors: [1, 2, 3]},
  {id: 'B', name: 'Building B', subtitle: 'Innovation Center · 3 floors', floors: [1, 2, 3]}
];

export const FLOORS = {};
BUILDINGS.forEach(b => {
  b.floors.forEach(f => {
    const fl = buildFloor(b.id, f);
    FLOORS[fl.key] = fl;
  });
});

/** Where Alex is right now (start point for directions). */
export const CURRENT_POSITION = {building: 'A', floor: 3, deskId: 'A3-D12', label: 'Your desk · A3-D12'};
