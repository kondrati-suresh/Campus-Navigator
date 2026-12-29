# Development roadmap

Campus Navigator currently models one fictional building. The milestones below describe proposed work. Each one has a way to check that it is ready.

## Available today

- [x] Search 17 mapped places on two floors and see the selected room on an interactive plan.
- [x] Choose an origin, compare lift and stair routes, and read directions one floor at a time.
- [x] Find study seats by amenity, open rooms via QR links and move a check-in between rooms.
- [x] Run the same frontend offline on Android and in a browser.
- [x] Share sample occupancy between local browser profiles and test competition for the final seat.

## Next — improve wayfinding

- [ ] Test searching, routing and checking in with TalkBack and keyboard-only navigation. Document the results and fix any focus traps.
- [ ] Add a lift outage setting. When the lift is unavailable, explain why a step-free route between floors cannot be offered.
- [ ] Let people report a missing room or incorrect route without including a location history.

**Exit check** — someone using a screen reader can choose an origin and destination, follow each step, and identify an unavailable route.

## Then — support a second building

- [ ] Separate room data and connection points from the Rowan Hall layout.
- [ ] Document a floor plan format with stable room IDs, entrances, door coordinates, distances and accessible connections.
- [ ] Validate imports for overlapping rooms, missing doorways, duplicate identifiers and unreachable destinations.
- [ ] Exercise intersections and closed corridors with a second fictional building and route tests.

**Exit check** — a contributor can add a building using documented data files without changing the route engine.

## Before a campus pilot

- [ ] Obtain permission to use floor plans and verify routes on site with campus staff and accessibility reviewers.
- [ ] Agree on the source of occupancy counts, how to show stale data and what information should expire.
- [ ] Test a campus-approved service with concurrent users, interrupted connections and offline fallback.
- [ ] Publish the pilot's limitations, device compatibility and anonymized usability findings with permission.

**Exit check** — building owners have verified the map, users can distinguish current and stale counts, and the pilot has a documented privacy and support process.

[Suggest a change](https://github.com/kondrati-suresh/Campus-Navigator/issues/new) or read the [contribution guide](CONTRIBUTING.md).
