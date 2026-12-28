# Combat and arena audio

All playback uses local PCM WAV files, the native Web Audio graph and the game’s master volume. The [167-file bank](../public/audio) includes 42 announcer lines, 56 raider calls and 69 effects and ambience clips.

## Announcer

The announcer uses two original spoken takes from Sound. Each line has a separate attack and tail, light compression, a lowered pitch, low-mid emphasis and a short sequence of room reflections. The final files are 24 kHz mono. Use **Settings → Announcer** to change speech volume independently or turn it off.

| Event | Example |
| --- | --- |
| Two or three kills with no more than 3.5 seconds between them | [Double kill](../public/audio/voice-double.wav) · [Triple kill](../public/audio/voice-triple.wav) |
| Five kills in a life, taking out a player on a streak or getting your killer back | [Killing spree](../public/audio/voice-spree.wav) · [Shutdown](../public/audio/voice-shutdown.wav) · [Revenge](../public/audio/voice-revenge.wav) |
| Stopping a carrier within 5 m of a valid capture or reaching match point | [Flag denied](../public/audio/voice-denied.wav) · [One kill remaining](../public/audio/voice-lastKill.wav) |
| Holdout | [Heavy inbound](../public/audio/voice-heavy.wav) · [The Warden approaches](../public/audio/voice-warden.wav) · [All waves cleared](../public/audio/voice-complete.wav) |

The [host](../src/announcer.ts) records numbered events in a short history. Clients skip stale or duplicate entries, keep personal callouts private and play one voice at a time. Results can interrupt lower-priority lines. Spectator audio follows the living teammate on screen while the viewer keeps their own medal history.

## Holdout cues

Four additional voices perform the [raider calls](../src/raids.ts). They play from a position in the world and fade behind obstacles. A captain can call for a [flank](../public/audio/raid-flank.wav). A recruit can [panic](../public/audio/raid-run.wav) when its leader falls. The Warden [warns before firing](../public/audio/raid-time.wav). The voices duck while the announcer speaks. The Announcer control adjusts the announcer independently of the squad.

Listen for a [stack order](../public/audio/raid-stack.wav) followed by a [breach](../public/audio/raid-breach.wav), a [shield break call](../public/audio/raid-shields.wav) or a [rescue call](../public/audio/raid-rescue.wav). A [grenade warning](../public/audio/raid-grenade.wav) takes priority even if a captain falls. The Warden switches from [advance](../public/audio/raid-advance.wav) to [hunt](../public/audio/raid-hunt.wav) in the last phase.

The player hears the overshield [break](../public/audio/layer-break.wav), [charge](../public/audio/layer-charge.wav) and [reach full strength](../public/audio/layer-full.wav). Taking damage interrupts the charging sound. Switching the spectated player resets the cue history for that meter.

Six effects help identify the threat. [Rotor wash](../public/audio/tac-rotor.wav) and a [passing vehicle](../public/audio/tac-flyby.wav) signal movement. A [pin](../public/audio/tac-pin.wav) warns of a throw and a [hiss](../public/audio/tac-hiss.wav) marks a new smoke cloud. Listen for [steel impacts](../public/audio/tac-steel.wav) and a [shattering plate](../public/audio/tac-plate.wav) to distinguish blocked shots from a shield breaking. Each cue follows a match timestamp so a guest can receive repeated snapshots without hearing an event twice.

Approach sounds include [train doors](../public/audio/entry-train.wav), [loose stone](../public/audio/entry-stone.wav), a [freight lift](../public/audio/entry-lift.wav) and a [boat](../public/audio/entry-boat.wav). Consecutive attackers using the same approach share a sound for seven seconds. The entrance light and HUD marker still show each warning.

## Arena sounds

[The environmental mix](../src/soundscape.ts) follows player position, camera direction and [match time](../src/cycles.ts). Only one loop runs at a time. A short overlap blends each loop end into its start. Muting, leaving play or opening the pause menu stops the loop. Repeated network snapshots cannot retrigger one-shot cues.

| Map | Local effects | Trigger |
| --- | --- | --- |
| The Vault | `alarm` | A cluster of short bell strikes near the breached door every 28 seconds. Distance limits it to the stacks. |
| Spillway | `sluice`, `current`, `splash` | The horn starts three seconds before the gate moves. Noise follows the advancing water. A splash shares the footstep’s stance, range and occlusion checks. |
| Switchyard | `freight` | Wheel clatter approaches from the west and follows the train along the quay. |
| Turbine | `dynamo` | The generator rises in level near the shaft and fades towards the perimeter. |
| High Relay | `summit` | Wind is strongest at the fort and the exposed north and south bends. |
| The Grand | `atrium` | The empty room is loudest near the centre of the baths. |
| Last Stop | `subway` | A low rumble pans along the outbound tracks. |
| Sun Court | `desert` | Wind rises above the outer walls as the listener climbs the sanctuary. |
| Stormwatch | `storm` | Driving rain softens inside the rescue hangar. |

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
6. A small bank of filtered, panned delay taps adds reflections. The Vault has a shorter return than Turbine. Last Stop preserves more treble along the tiled platforms, while The Grand has a softer tail. The open court returns a distant reflection. Rain dominates the exposed rescue platform until you enter the north hangar. A compressor limits busy volleys before the volume control. A small output trim leaves room for overlapping transients. Pausing clears pending voices and disconnects the returns.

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
