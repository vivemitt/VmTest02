/**
 * Workplace service — spaces, desks, bookings and wayfinding (mock).
 *
 * Designed to be backed by Workplace Service Delivery:
 *   Buildings / floors / spaces ... sn_wsd_core_building, sn_wsd_core_floor, sn_wsd_core_space
 *   Reservable units ............... sn_wsd_core_reservable_module
 *   Reservations ................... sn_wsd_rsv_reservation
 *   Indoor maps .................... sn_im_* (Indoor Mapping) or a GeoJSON floor source
 */
import {BUILDINGS, CURRENT_POSITION, FLOORS, PLAN, ZONE_TYPES} from '../data/workplace-data.js';
import {PEOPLE, EMPLOYEE} from '../data/employee-data.js';
import {deepClone, roundTrip} from './service-config.js';

/** Session bookings added by the user. */
const USER_BOOKINGS = [];

function applyOccupancy(floors) {
  const taken = new Map();
  PEOPLE.forEach(p => taken.set(p.location.desk, p.name));
  taken.set(EMPLOYEE.location.desk, EMPLOYEE.name);
  Object.values(floors).forEach(fl => {
    fl.desks.forEach(d => {
      if (taken.has(d.id)) {
        d.status = 'occupied';
        d.occupant = taken.get(d.id);
      }
    });
    fl.spaces.forEach(s => {
      USER_BOOKINGS.filter(b => b.spaceId === s.id).forEach(b => {
        s.bookings = [...(s.bookings || []), {start: b.start, end: b.end, title: b.title, mine: true}];
      });
    });
  });
  return floors;
}

export async function getWorkplace() {
  await roundTrip(500);
  return {
    plan: {...PLAN},
    buildings: deepClone(BUILDINGS),
    floors: applyOccupancy(deepClone(FLOORS)),
    zoneTypes: deepClone(ZONE_TYPES),
    current: {...CURRENT_POSITION}
  };
}

const toMinutes = t => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

/** Validates and books a room (sn_wsd_rsv_reservation insert). */
export async function bookRoom({spaceId, date, start, end, title, attendees}) {
  await roundTrip(750);
  const floor = FLOORS[spaceId.slice(0, 2)];
  const space = floor && floor.spaces.find(s => s.id === spaceId);
  if (!space || !ZONE_TYPES[space.type]?.bookable) throw new Error('This space cannot be booked');
  if (toMinutes(end) <= toMinutes(start)) throw new Error('End time must be after start time');
  if (attendees > space.capacity) throw new Error('Too many attendees for this room');
  const existing = [...(space.bookings || []), ...USER_BOOKINGS.filter(b => b.spaceId === spaceId && b.date === date)];
  const clash = existing.find(b => toMinutes(start) < toMinutes(b.end) && toMinutes(end) > toMinutes(b.start));
  if (clash) {
    const err = new Error(`Conflicts with "${clash.title}" (${clash.start}–${clash.end})`);
    err.conflict = clash;
    throw err;
  }
  const booking = {
    id: `RSV${String(10000 + USER_BOOKINGS.length + 1)}`,
    spaceId,
    spaceName: space.name,
    building: space.building,
    floor: space.floor,
    date,
    start,
    end,
    title: title || 'Meeting',
    attendees
  };
  USER_BOOKINGS.push(booking);
  return booking;
}

export async function bookDesk({deskId, date}) {
  await roundTrip(600);
  const floor = FLOORS[deskId.slice(0, 2)];
  const desk = floor && floor.desks.find(d => d.id === deskId);
  if (!desk) throw new Error('Desk not found');
  return {id: `DSK${deskId.replace(/\W/g, '')}`, deskId, date};
}

/* ---------- Wayfinding ---------- */

const CORRIDOR_Y = PLAN.corridorY;

function findSpace(floors, spaceId) {
  const fl = floors[spaceId.slice(0, 2)];
  return fl && fl.spaces.find(s => s.id === spaceId);
}

function findDesk(floors, deskId) {
  const fl = floors[deskId.slice(0, 2)];
  return fl && fl.desks.find(d => d.id === deskId);
}

function centre(space) {
  return {x: space.x + space.w / 2, y: space.y + space.h / 2};
}

/** Points from a target (space or desk) out to the corridor spine. */
function legToCorridor(floors, target) {
  if (target.kind === 'desk') {
    const desk = findDesk(floors, target.id);
    const ws = findSpace(floors, desk.spaceId);
    const aisleY = ws.door === 'top' ? ws.y + 18 : ws.y + ws.h - 18;
    return [
      {x: desk.x, y: desk.y},
      {x: desk.x, y: aisleY},
      {x: ws.doorPt.x, y: aisleY},
      ws.doorPt,
      {x: ws.doorPt.x, y: CORRIDOR_Y}
    ];
  }
  if (target.kind === 'point') {
    return [target.pt, {x: target.pt.x, y: CORRIDOR_Y}];
  }
  const space = findSpace(floors, target.id);
  const c = space.type === 'exit' ? space.doorPt : centre(space);
  return [c, space.doorPt, {x: space.doorPt.x, y: CORRIDOR_Y}];
}

function joinLegs(fromLeg, toLeg) {
  const back = [...toLeg].reverse();
  return [...fromLeg, ...back];
}

function length(points) {
  let d = 0;
  for (let i = 1; i < points.length; i++) {
    d += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return d;
}

function landmarksAlong(floor, points) {
  const xs = points.map(p => p.x);
  const min = Math.min(...xs);
  const max = Math.max(...xs);
  const notable = ['cafeteria', 'reception', 'collab', 'restroom', 'wellness', 'conference'];
  return floor.spaces
    .filter(s => notable.includes(s.type) && s.doorPt.x >= min && s.doorPt.x <= max)
    .slice(0, 3)
    .map(s => s.name);
}

const METRES_PER_UNIT = 0.065;
const WALK_MPS = 1.3;

/**
 * Builds a multi-floor, multi-building route.
 * @param floors  floors map from getWorkplace()
 * @param from    {building, floor, kind: 'desk'|'space', id}
 * @param to      {building, floor, kind: 'desk'|'space', id}
 * @returns {segments: [{building, floor, points, instruction, landmarks}], minutes, metres}
 */
export function planRoute(floors, from, to) {
  const segments = [];
  const elevator = (b, f) => ({kind: 'space', id: `${b}${f}-ELV`, building: b, floor: f});
  const lobbyExit = (b, f) => ({kind: 'space', id: `${b}${f}-${b === 'A' ? 'EXE' : 'EXW'}`, building: b, floor: f});

  const push = (start, end, instruction) => {
    const fl = floors[`${start.building}${start.floor}`];
    const points = joinLegs(legToCorridor(floors, start), legToCorridor(floors, end));
    segments.push({
      building: start.building,
      floor: start.floor,
      points,
      instruction,
      landmarks: landmarksAlong(fl, points),
      units: length(points)
    });
  };

  if (from.building === to.building) {
    if (from.floor === to.floor) {
      push(from, to, 'walk');
    } else {
      push(from, elevator(from.building, from.floor), 'to-elevator');
      push(elevator(to.building, to.floor), to, 'from-elevator');
    }
  } else {
    // Leave via the ground-floor courtyard doors and cross to the other building.
    if (from.floor !== 1) {
      push(from, elevator(from.building, from.floor), 'to-elevator');
      push(elevator(from.building, 1), lobbyExit(from.building, 1), 'to-courtyard');
    } else {
      push(from, lobbyExit(from.building, 1), 'to-courtyard');
    }
    if (to.floor !== 1) {
      push(lobbyExit(to.building, 1), elevator(to.building, 1), 'courtyard-to-elevator');
      push(elevator(to.building, to.floor), to, 'from-elevator');
    } else {
      push(lobbyExit(to.building, 1), to, 'from-courtyard');
    }
  }

  const units = segments.reduce((sum, s) => sum + s.units, 0);
  const metres = Math.round(units * METRES_PER_UNIT);
  const floorChanges = segments.filter(s => s.instruction === 'to-elevator').length;
  const crossesCourtyard = from.building !== to.building;
  const minutes = Math.max(
    1,
    Math.round(metres / WALK_MPS / 60 + floorChanges * 1 + (crossesCourtyard ? 2 : 0))
  );
  return {segments, metres, minutes, from, to};
}

export {findSpace, findDesk};
