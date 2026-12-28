# Sublevel floorplans

Each map starts as a measured [plan](../../src/maps/plan.ts). Start positions include a facing direction. Cover has a height, bridges have an underside, and ramps have a direction. The menu, collision system, pathfinding and [environment renderer](../art/arenas/in-game.md) use the same definitions. Select **Routes** on the map preview to see the tactical view in a lobby or solo setup.

## Competitive arenas

The first five plans use 1.5 times the original width and depth, giving each arena 2.25 times its original footprint. Deck heights, player speed and jump height are unchanged. The extra distance makes the ramps gentler. Doors, stairs, equipment and vehicles use human-scale dimensions. Longer walls and platforms have more window bays, trusses and supports. The Grand adds an intermediate pool rim below two upper galleries.

| Arena | Footprint | Upper level | Starts per team | Additional FFA starts | Main decision |
| --- | --- | --- | --- | --- | --- |
| [The Vault](vault.svg) | 54 × 42 m | Flat | 9 | 4 | Risk the crossing or take the aisle |
| [Spillway](spillway.svg) | 81 × 54 m | +3.35 m | 11 | 4 | Contest the bridge or fight underneath |
| [Switchyard](switchyard.svg) | 75 × 60 m | +2.4 m | 9 | 4 | Hold the long dock or cut between cars |
| [Turbine](turbine.svg) | 63 × 63 m | +3.1 m | 11 | 4 | Follow the inner loop or flank the galleries |
| [High Relay](relay.svg) | 87 × 63 m | +3.8 m | 10 | 2 | Take the fort or circle the perimeter |
| [The Grand](grand.svg) | 69 × 49 m | +1.44 m and +3.6 m | 8 | 6 | Cross the drained baths or flank through the kitchen |

## Holdout only

Each site has one defender base with two sheltered spawn groups and two raider approaches. The selectors, host and match constructor use the same [mode-specific lists](../../src/maps/index.ts). Dimensions give the outer bounds. The [map outlines](../../src/maps/stronghold.ts) also define the real cliff faces, station walls and open sea. Red triangles mark possible enemy starts. A warning identifies the active approach before a raider appears.

| Site | Bounds | Upper level | Defender starts | Raider starts | Main decision |
| --- | --- | --- | --- | --- | --- |
| [Last Stop](metro.svg) | 95 × 61 m | +3.3 m | 16 | 16 | Watch the platform or cut through the baggage hall |
| [Sun Court](court.svg) | 83 × 77 m | +2.25 m | 16 | 15 | Cover the cistern or take a gallery above the canyon |
| [Stormwatch](storm.svg) | 73 × 85 m | +3.45 m | 16 | 16 | Switch piers on the bridge or circle back via the apron |

Red diamonds mark [squad landing sites](../../src/insertions.ts). A squad in transit counts toward the current roster. Raiders can be hit on the way in. If a defender occupies a landing site, the blocked soldier returns to the queue. The next attack still needs a warning.

- **Last Stop** has a wider freight platform. The south track is reserved for a two-car train. Closed doors cut off shots. Aim into a lit vestibule as it opens.
- **Sun Court** has a wider west ravine and low stone cover on both sides of the sanctuary stairs. Watch for moving ropes on the cliffs. A marksman can pause for a single shot after a visible glint.
- **Stormwatch** has a recessed east berth with three ladder exits. The helicopter lowers troops onto the opposite pier. Keep the bridge clear for a quick rotation.

## Reading the plans

North is up. The grid spacing is 2 m. Pale grey blocks break sightlines, darker blocks provide low cover, and blue decks with dashed edges have an underpass. A short dashed outline across a gap marks a roof or lintel above an open passage. Chevrons point uphill. Triangles mark starts and their facing direction. Team modes use the matching colour. Free for all uses every colour. Flags mark the bases, and the gold letters mark the Pump (P), Scout (S) and GL2 (G).

Orange lines show direct approaches. Green dashes show flanks and rotations. Pink dots show example sightlines and crosshairs mark firing positions. Each segment of a sightline represents a separate shot. A turn in a line marks a change of firing position. These are examples of playable angles, not a complete visibility map.

## Design references and decisions

- Give each map a memorable central fight that still makes sense with other objectives. Clear landmarks and return routes are especially useful in a small room with new players. That informed the bridge, core and fort designs. [Bungie’s Halo environment design interview](https://bnetarchive.haloman30.com/News/content63f9.html?cid=54&type=topnews)
- Give alternate routes different ranges, rewards and counterpositions. Switchyard pairs a raised sightline with a broken-up low path and several crossing points. [Treyarch on multiplayer lanes](https://news.xbox.com/en-us/2025/10/27/how-treyarch-crafts-multiplayer-maps-call-of-duty-black-ops-7/)
- Let positioning create an advantage while giving opponents another way through. On Spillway and Turbine the area directly beneath a strong firing position is covered by its own deck. [Infinity Ward on power positions](https://blog.activision.com/call-of-duty/2019-08/Modern-Warfare-Multiplayer-First-Look-Creating-Multiplayer-Maps)
- Keep basic routes understandable at a glance and leave room for players to discover rotations. I used the public session descriptions for two GDC talks as prompts for that review. [Andrew Yoder on casual and competitive maps](https://www.gdcvault.com/play/1025183/Level-Design-Workshop-The-Holy), [Shawn Snelling and Salvatore Garozzo on competitive level design](https://www.gdcvault.com/play/1021868/Community-Level-Design-for-Competitive)
- Review spawn locations against connectivity and visibility. The paper inspired the graph and visibility checks. The distances, timers and live scoring weights here are specific to this prototype. [Ballabio and Loiacono, *Heuristics for Placing the Spawn Points in Multiplayer First Person Shooters*](https://ieee-cog.org/2019/papers/paper_59.pdf#page=1)

## 01 · The Vault

![The Vault routes and sightlines](vault.svg)

The shortest map is deliberately flat. From either flag room, take one of two exits to reach a waist-high trolley or slip behind the parallel walls. The GL2 sits on metal in the gap between the central columns. Moving through it announces the approach. The Pump is just outside a 3.2 m opening into the strongroom. There is one way back out. Tall cabinets and an overturned bullion cart protect part of the approach. The south aisle leaves enough room to use the Scout.

The firing positions at the ends of the aisle are on the ground. Widening the two pairs of corner walls closed four narrow views onto shoulders at the rear starts. The short crosscuts remain open. [Edit The Vault](../../src/maps/vault.ts)

## 02 · Spillway

![Spillway bridge and underpass](spillway.svg)

The 27 m central deck runs north to south above the east–west flag run. A player on the bridge can cover the two basins, but must leave the rail to look into the underpass. The Scout and Pump sit on opposite ends of the upper deck. The GL2 sits on the floor below. Every 34 seconds the sluices send a shallow surge through the lower channel. The splash follows the step without changing speed, damage or the bots’ hearing range. Both gravel banks offer a narrow bypass around the ramps.

A central screen and offset return walls shelter each flag room. Rear and corner starts spread defenders between the banks. Early one-on-one CTF tests produced repeated trades under the bridge, so a solo bot now varies its route on successive attacks. [Edit Spillway](../../src/maps/spillway.ts)

## 03 · Switchyard

![Switchyard siding and freight lanes](switchyard.svg)

The 24 m northern siding offers a long view and the Scout. Both teams can climb it. The freight lanes screen the starts and create short crossing opportunities by the GL2. The forklift and timber stacks in the south offer shorter angles around the Pump. A carrier can cross the two open wagons at midfield over a 22 cm sill. Their roofs and loaded ends stop shots. The passing freight train stays beyond the north perimeter. [Edit Switchyard](../../src/maps/switchyard.ts)

## 04 · Turbine

![Turbine rings and galleries](turbine.svg)

The central spindle cuts the direct sightline between the bases. The steel grate around its foundation spans a 16 m shaft. Movement, grenades and shots still meet the floor at ground level. From gallery height a player can shoot over the lower cooling jackets on either side. Players choose a side of the core, then turn back in or keep rotating around the outside. The two elevated galleries cover the approaches to the core. A runner can cross underneath either gallery. Each base has a screen between its flag and the gallery.

The Scout sits north of the core and GL2 to the south. The long southern route offers the Pump for a close fight on the way back in. [Edit Turbine](../../src/maps/turbine.ts)

## 05 · High Relay

![High Relay diagonal flag rooms and fort](relay.svg)

Plowed lanes follow the existing tire tracks past the barracks and the garage. Snowbanks, drifting snow and ice do not change cover, speed or traction. The offset flag rooms and stepped cabin walls change the angle of the return trip. Four 13.5 m ramps lead onto the 19.5 m square fort. Its central pillar keeps a single player from covering all four at once. The Scout and GL2 are on opposite sides of the pillar. Corner parapets protect a crouched player overlooking the low road.

The low perimeter bends have a Pump each. The additional pad rewards a carrier for taking the longer route in either direction. A pair of screens at each end separates the flag approach from the backfield starts. [Edit High Relay](../../src/maps/relay.ts)

## 06 · The Grand

![The Grand baths, staff corridors and balconies](grand.svg)

The tiled floor of the drained pool is level with the back corridors. Climb the rim to drop in for the GL2. Both upper galleries overlook the pool and both have a ground-level passage beneath. The Scout sits on the reception balcony. The Pump waits between the kitchen counters. [Edit The Grand](../../src/maps/grand.ts)

## H1 · Last Stop

![Last Stop platforms and mezzanine](metro.svg)

The west ticket hall has a Scout near its northern exit. Three carriages screen the east platform. A second line runs south past the baggage conveyor. The approaches meet below the clock. The Pump covers the underpass and the GL2 is on the open platform. A second route goes over the transfer bridge. [Edit Last Stop](../../src/maps/metro.ts)

## H2 · Sun Court

![Sun Court ramps, ruins and sanctuary](court.svg)

The south sanctuary has two ramps and a covered crossing behind the forward altar. Raiders emerge under the western aqueduct or turn through the eastern tombs. Each gallery has stairs at both ends. Take the Pump on the low western approach, the Scout on the eastern terrace or the GL2 at the broken cistern. [Edit Sun Court](../../src/maps/court.ts)

## H3 · Stormwatch

![Stormwatch north hangar, helipad, split piers and crossbridge](storm.svg)

The north hangar opens onto a helipad. Crouch under the 1.28 m tail boom to switch sides in cover. A 26 m bridge spans the cut between the long freight pier and the shorter boarding dock. Each end has two ramps. The Scout is on the west deck, the GL2 on the bridge and the Pump on the apron. The sea has no walkable floor. [Edit Stormwatch](../../src/maps/storm.ts)

## Spawn rules and verification

1. Competitive team starts stay in their own half even under pressure. Holdout uses blue starts for defenders and red ones for raiders. Occupied starts within 1.55 m of a living player are excluded.
2. The host checks the enemy view of each start at head, torso, helmet edge and shoulder height. It treats direct visibility or an enemy closer than 5.5 m as dangerous. Safe choices take precedence.
3. The remaining scores account for distance, aim, recent fire, visible routes out to 2.8 and 5 m, fresh deaths, recently used starts and nearby allies. A random choice among similar scores makes repeat spawns harder to predict.
4. Death starts a 2.6 s timer. If every remaining location is dangerous, the host checks again for up to 1.25 s. A normal respawn grants 1.9 s of protection. The fallback grants 3 s. Opening protection lasts 1.25 s. Firing, acquiring a pickup or stealing a flag ends protection.
5. Holdout spends a shared life when a defender dies in combat. At zero reserves, a fallen defender sits out until the next resupply. Raiders have no spawn protection. The host checks for danger again before deploying an attacker. A replacement start gets a fresh warning.
6. Human Holdout slots have a separate 100-point overshield. Damage resets its 2.25 s recharge delay. The shield recovers 40 points per second. Firing and leaving the start do not cancel it. Fill bots and raiders do not get one.

Run `npm run plans` to refresh the diagrams. [Map tests](../../tests/maps.test.ts) traverse the drawn routes in both directions, check every marked sightline and verify reachability of objectives, spawn points, flanks and perches. [Spawn tests](../../tests/spawns.test.ts) add occupied starts, campers, exposed shoulders, aimed exits, recent deaths and an artificial siege. The [playtest notes](playtests.md) describe the simulated matches and their limits.
