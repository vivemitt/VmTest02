/**
 * Global search across people, places, services, policies and work items.
 *
 * Mock implementation: an in-memory scored match. In production this maps
 * to ServiceNow AI Search (sys_search_*) / Zing with a search profile that
 * spans sys_user, kb_knowledge, sc_cat_item, task and WSD spaces.
 */
import {PEOPLE, POLICIES, SERVICES} from '../data/employee-data.js';
import {FLOORS, ZONE_TYPES} from '../data/workplace-data.js';

const STOP = /\b(meeting|conference|room|rooms|the|a|an|where|is|find|me|show|my|to|of|for|please|located|how|do|i|get)\b/g;

function normalise(q) {
  return q.toLowerCase().replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function score(haystack, needle, fullQuery) {
  const h = haystack.toLowerCase();
  if (!needle) return 0;
  if (h === needle || h === fullQuery) return 100;
  if (h.startsWith(needle)) return 80;
  if (h.split(/\s+/).some(w => w.startsWith(needle))) return 60;
  if (h.includes(needle)) return 40;
  return 0;
}

const NAMED_SPACES = Object.values(FLOORS).flatMap(fl =>
  fl.spaces.filter(s => !['exit', 'stairs'].includes(s.type))
);

export function searchAll(query, {workItems = []} = {}) {
  const full = normalise(query);
  if (full.length < 2) return {people: [], places: [], services: [], policies: [], work: [], total: 0};
  const core = full.replace(STOP, ' ').replace(/\s+/g, ' ').trim() || full;

  const rank = (items, fields) =>
    items
      .map(item => {
        const s = Math.max(...fields(item).map(f => score(f || '', core, full)));
        return {item, s};
      })
      .filter(r => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .map(r => r.item);

  const people = rank(PEOPLE, p => [p.name, p.title, p.department]).slice(0, 4);
  const places = rank(NAMED_SPACES, s => [s.name, ZONE_TYPES[s.type]?.label, `${s.name} ${ZONE_TYPES[s.type]?.label}`])
    // De-duplicate generic amenity names (e.g. "Restrooms" on every floor).
    .filter((s, i, arr) => arr.findIndex(o => o.name === s.name) === i)
    .slice(0, 5);
  const services = rank(SERVICES, s => [s.title, s.description]).slice(0, 4);
  const policies = rank(POLICIES, p => [p.title, ...p.keywords]).slice(0, 3);
  const work = rank(workItems, w => [w.title, w.id]).slice(0, 3);

  return {
    people,
    places,
    services,
    policies,
    work,
    total: people.length + places.length + services.length + policies.length + work.length
  };
}
