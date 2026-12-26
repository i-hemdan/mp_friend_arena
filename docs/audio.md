# Combat and arena audio

All playback uses local PCM WAV files, the native Web Audio graph and the game’s master volume. The [52-file bank](../public/audio) includes 23 combat and movement edits at 32 kHz, seven arena effects at 24 kHz, the reload and equip cues, and 20 footstep and crawl takes. The combat and arena recordings from Sound were edited as mono, 16-bit samples.

## Arena sounds

[The environmental mix](../src/soundscape.ts) follows player position, camera direction and [match time](../src/cycles.ts). Only one loop runs at a time. A short overlap blends each loop end into its start. Muting, leaving play or opening the pause menu stops the loop. Repeated network snapshots cannot retrigger one-shot cues.

| Map | Local effects | Trigger |
| --- | --- | --- |
| The Vault | `alarm` | A cluster of short bell strikes near the breached door every 28 seconds. Distance limits it to the stacks. |
| Spillway | `sluice`, `current`, `splash` | The horn starts three seconds before the gate moves. Noise follows the advancing water. A splash shares the footstep’s stance, range and occlusion checks. |
| Switchyard | `freight` | Wheel clatter approaches from the west and follows the train along the quay. |
| Turbine | `dynamo` | The generator rises in level near the shaft and fades towards the perimeter. |
| High Relay | `summit` | Wind is strongest at the fort and the exposed north and south bends. |

## Listen

[Play the 10-second stereo mix](combat-preview.wav). This is a staged exchange in The Vault rendered offline through the game mixer, with the volume at 100%. It uses the same positional effects, material hits, room reflections and physics contacts as a match. The preview stays outside the game download.

| Time | What to listen for |
| --- | --- |
| 0.2 s | Two incoming rounds crack past the listener and hit concrete behind them |
| 0.8 s | R30 burst, hit confirmations and brass falling to the floor |
| 1.8 s | K12 shots at a protected target, then an exposed one |
| 2.8 s | Pump shot, action cycling and equipment hitting the ground |
| 4.0 s | Scout report and bolt cycling |
| 5.5 s | GL2 launch, then a detonation a quarter-second later |
| 7.6 s | Rifle fire into steel, ricochets, a jump and a landing on metal |

## From a shot to a sound

1. The host resolves the shot against the actual map, including slopes and the undersides of decks. It records the muzzle-side eye position, each impact, the surface normal and any target.
2. A guest receives each new shot once. The renderer and mixer track their own event IDs. Repeated frames cannot turn one round into multiple reports.
3. At close range the shooter hears the weapon immediately. Other players hear the report after a distance-dependent delay. Long shots blend with a distant recording. Occluded sounds lose high frequencies and level.
4. A near miss requires the listener to be beside a hostile bullet’s unobstructed path. The closest pass across the entire volley supplies the pan, pitch sweep and volume. A bullet stopped before the listener cannot trigger it. Direct hits use a separate impact cue.
5. The closest material hit supplies the impact. A glancing strike on metal favours a ricochet. The impact delay includes the outward bullet path and the return trip to the listener. A grenade has separate launch and detonation events.
6. A small bank of filtered, panned delay taps adds reflections. The Vault has a shorter return than Turbine. Outdoor yards are drier and the underside of the Spillway deck has its own setting. A compressor limits busy volleys before the volume control. A small output trim leaves room for overlapping transients. Pausing clears pending voices and disconnects the returns.

## Recordings and edits

The edits trim start silence, preserve attack transients, downmix for positional panning and taper tails to avoid clicks. All layers below come from the recorded takes.

| Sounds | Source and treatment |
| --- | --- |
| R30 and K12 | Carbine and sidearm transients reinforced with a short section of the long rifle and shotgun respectively |
| Pump and Scout | Individual full reports plus separate pump and bolt recordings, timed to the visible action |
| GL2 | A hollow launch layered with a light mechanical click and short shotgun body, followed by a separate explosion with debris |
| Bullet pass and ricochet | The close crack has a short whistle tail. Ricochets combine a spinning metallic ping and a plate strike |
| Body, head, kill, shield | A vest impact with a concrete tick, a helmet ping with a shortened steel ring, an elimination snap with a second metallic accent, and a muted clank with a brass rebound |
| Materials and distant fire | Separate concrete, wood, steel, soil and distant report recordings |
| Movement and debris | Webbing, heavy landing, falling equipment and bouncing brass. Ground contact drives the landing and casing events |

The [mixer](../src/audio.ts) schedules the clips. [Acoustics](../src/acoustics.ts) contains the range curves, cover checks, closest-pass test and room presets. [Browser verification](../tools/feedback.ts) uses a muted, isolated page to check sound selection, hit feedback and repeated snapshots. It also measures the actual stereo peak of six concurrent blasts at full, half and zero volume.
