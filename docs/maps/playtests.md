# Playtest log

## Cover, reinforcement routes and scavenging

These are automated games. They measure the behavior of the simulation, including when a route fails or a wave stalls. Human difficulty still needs a playtest.

### Holdout pacing

The previous nine-wave roster ranged from 72 attackers solo to 207 with six defenders. It now ranges from 120 to 315. A solo wave has room for four active raiders at first, five from wave four, and six from wave seven. Each additional defender adds one place. Attackers also share a firing limit per target, so the number of enemies on the map can grow without every enemy firing at once.

`node tools/holdout.ts 12` ran twelve seeds at 60 Hz for each map, difficulty and defender count. All 324 bot-only games ended in a victory or squad elimination. The host started 2,583 waves. The longest wave including its countdown took at most 149 seconds. The largest roster used 21 player slots including dead raiders waiting for removal. No wave exceeded its active raider limit, with the Warden counting twice. The test checked announced gates, advertised transport exits, passenger positions and valid footing. Bot defenders have 100 health and no overshield.

| Difficulty | Defenders | Clears out of 36 | Mean waves cleared | Median match length in seconds |
| --- | ---: | ---: | ---: | ---: |
| Easy | 1 | 29 | 8.75 | 765 |
| Easy | 3 | 36 | 9.00 | 713.5 |
| Easy | 6 | 36 | 9.00 | 723.5 |
| Medium | 1 | 0 | 6.53 | 573.5 |
| Medium | 3 | 2 | 7.56 | 642.5 |
| Medium | 6 | 36 | 9.00 | 795 |
| Hard | 1 | 0 | 3.81 | 301.5 |
| Hard | 3 | 0 | 5.69 | 410 |
| Hard | 6 | 1 | 7.31 | 599.5 |

### Medium with one scripted player

`node tools/holdout-pilot.ts 3` sends commands to one player seat. Allies are normal fill bots. Every map and team size gets three pairs of runs. Each pair starts with the same seeds. The control removes the player's overshield every tick. The regular match uses the 100-point overshield with its normal recharge. Each row below includes nine attempts per configuration.

| Defenders | Clears with shield | Clears without | Player deaths with / without | Mean time to first shot with shield |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 6 | 0 | 79 / 93 | 6.54 s |
| 3 | 8 | 3 | 19 / 48 | 4.60 s |
| 6 | 8 | 8 | 5 / 10 | 3.76 s |

All 27 squads with the shield reached wave nine. Five fell in the final wave. The 27 control squads cleared eleven matches. The first shot came 4.96 seconds into the action on average with the shield. On Last Stop and Stormwatch a rifleman can split off in wave one when the vehicle is already landing on the patrol’s side. In 90 additional paired solo openings on those two maps, the number of first shots taking longer than ten seconds fell from 18 to four. The longest wait on Last Stop went from 16.28 to 11.02 seconds.

| Site | Clears with shield | Mean time to first shot | Foot warnings by approach | Soldiers arriving by transport |
| --- | ---: | ---: | ---: | --- |
| Last Stop | 8 / 9 | 5.29 s | 747 / 747 | 462 by train |
| Sun Court | 7 / 9 | 3.44 s | 756 / 718 | 436 on ropes |
| Stormwatch | 7 / 9 | 6.15 s | 724 / 756 | 312 by boat and 143 by helicopter |

Across those 27 games there were 5,949 weapon drops. Raiders fired 6,315 shots while leaning and 8,834 while peeking up. Raiders started 237 blind-fire actions, 208 attempts to replace a lost leader, 106 feigned retreats and 79 attempts to drag a wounded soldier. These are action starts. A defender can interrupt an action before it succeeds.

### Difficulty in solo Holdout

The same Medium controller also played those nine solo starts with the normal overshield against Easy and Hard raiders. The simulation used the selected difficulty. Only the controller’s copy of the state kept Medium, so its reaction time, tracking error and movement decisions used the same settings across the three tiers.

| Controller | Raider difficulty | Clears out of 9 | Mean waves cleared |
| --- | --- | ---: | ---: |
| Medium | Easy | 9 | 9.00 |
| Medium | Medium | 6 | 8.67 |
| Medium | Hard | 0 | 5.33 |
| Hard | Hard | 1 | 6.78 |

The stronger controller reached the last wave in all three Last Stop games and cleared one. Sun Court and Stormwatch stopped it earlier. Both controllers use the ally AI and leave special weapons on the ground. These results do not include a human player scavenging a Pump or Scout between pushes.

### Competitive play

Three seeds for each combination of six maps, three modes, three difficulties and two to six players completed all 810 matches. The closest enemy at any of the 23,087 respawns was 6.73 m away. There were 308 deaths in the first three seconds after a respawn, four within 4 m of the start. All 308 players had already travelled at least 4 m. No bot went six seconds without moving or shooting while alive.

### Browser checks

In The Vault the R30 hit cover from both edges of the counter. With the feet and aim held fixed, leaning left and right each resulted in an 18-point body hit. Behind a low trolley, crouched fire hit the trolley and aimed fire over the top dealt 29 points. A two-client PeerJS drill split the eight shells from a single dropped Pump between players. The guest received three shells in the stowed weapon, the host took the remaining five and a repeated request left both inventories unchanged.

One additional match on each map produced 1,247 dropped weapons. A probe checked for legal footing, clear sight and a valid pickup target within 1.75 m. It found a local pickup position for 1,221 weapons. Bots had already claimed eight, four fell into the sea, one was empty and the last 13 were too recent to check at the final tick. The probe checks local access only. The full route to the gun is outside this test.

On 53 late-wave frames, packing players and drops into [shared columns](../../src/snapshot.ts) reduced the mean encoded packet size from 14,353 to 7,624 bytes before transport overhead. Each frame decoded to the same state as a full object sent with the same codec.

A recorded Last Stop frame with 19 characters and 24 dropped weapons took 1,018 draw calls. [Instancing the visible parts](../../src/models/instances.ts) reduced this to 192 with the same 542,006 triangles. Nine comparisons of the world render in Chrome at 960 × 600 with software WebGL showed identical pixels with and without batching. These counts measure rendering work and do not predict a particular device’s frame rate.

## Earlier Holdout base defense

`npm run playtest:holdout -- 12` runs twelve seeds for each combination of map, difficulty and squad size at 60 ticks per second. All 324 matches ended in a clear or squad elimination. The longest wave took 129 seconds including its countdown. Every living character had a valid position at their current stance. The largest match used six defender slots and eight raider slots. Every raider arrived at the gate and position in the last warning and waited for the warning timer. No wave exceeded its limit on active attackers, with the Warden counting as two.

### AI defenders

This run measures wave pacing and catches broken spawns or routes. All defenders here are bots. They have 100 health, leave special weapons for humans and get no overshield. Each row covers twelve starts on each of Last Stop, Sun Court and Stormwatch.

| Difficulty | Defenders | Clears out of 36 | Mean waves cleared | Median duration in seconds |
| --- | ---: | ---: | ---: | ---: |
| Easy | 1 | 36 | 9.00 | 632 |
| Easy | 3 | 36 | 9.00 | 542.5 |
| Easy | 6 | 36 | 9.00 | 523 |
| Medium | 1 | 0 | 6.86 | 506 |
| Medium | 3 | 0 | 7.19 | 449 |
| Medium | 6 | 19 | 8.50 | 511 |
| Hard | 1 | 0 | 6.14 | 442 |
| Hard | 3 | 0 | 6.28 | 372 |
| Hard | 6 | 10 | 8.06 | 457 |

### Overshield comparison

`node tools/holdout-pilot.ts 3` replays Medium with an external controller sending movement and combat commands to a human seat. Both runs of each pair use the same map, roster, controller seed and starting match seed. The control removes the overshield from that one seat on every tick. In the other run it has the normal 100-point overshield. All other defenders are regular allies. The log includes first shots, deaths by wave, gate use, time spent in the base and the longest gap between shots.

| Defenders | Clears with shield | Clears without | Mean player deaths with shield | Mean player deaths without |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 9/9 | 0/9 | 4.7 | 10.7 |
| 3 | 7/9 | 1/9 | 1.4 | 4.1 |
| 6 | 5/9 | 4/9 | 0.7 | 1.0 |

The shield made the biggest difference in solo play. These small samples measure a scripted controller. Human completion rates remain unmeasured. Paired games can diverge after the first exchange as the player survives hits, moves and changes enemy decisions.

### Approaches and movement

Across the 27 shielded runs, both entrances stayed active on every map. Times start when the countdown ends and measure the first shot by any combatant in each wave. Base time averages the percentage of live play the controller spent in its starting zone, sampled ten times per second. A gate warning can change if a defender moves into the spawn.

| Map | Clears | First shot, mean seconds | Time in base | Gate warnings |
| --- | ---: | ---: | ---: | --- |
| Sun Court | 8/9 | 4.49 | 52% | Aqueduct 598, Tomb gate 628 |
| Last Stop | 7/9 | 6.12 | 66% | East platform 591, Freight 630 |
| Stormwatch | 6/9 | 6.65 | 83% | Freight lift 601, Boarding dock 624 |

The pilot left the sanctuary most often and held the hangar longest. In a human session, watch whether the bridge launcher on Stormwatch is worth leaving cover for. Check whether a player can spot the captain’s raised arm and recognize a broken order with sound off.

### Competitive regression check

Two competitive runs, `npm run playtest -- 3 900 2` and `npm run playtest -- 3 900 6`, covered all six maps and all three competitive modes on Medium. All 108 matches finished. Of 3,530 respawns, none were exposed, offside or within 5.5 m of an opponent. There were 52 deaths within three seconds of spawning. The Grand accounted for 18 matches, 635 respawns and 13 of those deaths. Its longest match lasted 530 seconds.

## Strongroom and freight passages

After opening the vault and two midfield wagons, I repeated the expanded-arena run with the metal grate in Turbine. Eight seeds covered every combination of five maps, three modes, two through six players and three difficulty levels. All 1,800 matches finished within 900 simulated seconds. Mode columns give median time in seconds.

| Level | Finished | Free for all | Team deathmatch | Capture the flag | Respawns | Deaths within 3 s | Stuck |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 600 / 600 | 99 | 175 | 96.5 | 16,077 | 116 | 0 |
| Medium | 600 / 600 | 95 | 171 | 102.5 | 17,517 | 283 | 0 |
| Hard | 600 / 600 | 87 | 156 | 134.5 | 20,676 | 595 | 0 |

Across 54,270 respawns, no player started in enemy sight, within 5.5 m of an enemy or on the wrong side in team modes. The nearest opponent was 7.44 m away. There were 994 deaths within three seconds of spawning. All occurred after travelling at least four metres. The longest round lasted 709 simulated seconds.

The [browser checks](../../tools/arena-art.ts) also cast rays through the rendered entrances at standing and crouched eye heights and through the steel grate. They check splash particles below the bridge and dry footsteps on top. The [audio checks](../../tools/feedback.ts) cover all seven arena effects and verify that pausing stops each loop.

## Expanded arenas

Each arena grew by 50% in both horizontal dimensions. Player movement, weapons, difficulty profiles and upper floor heights stayed the same. The figures below use eight seeds for every combination of five maps, three modes, two through six players and three difficulty levels. Each match ran at 60 ticks per second with a 900 s cutoff. Times are median simulated seconds for each mode.

| Level | Finished | Free for all | Team deathmatch | Capture the flag | Respawns | Deaths within 3 s | Stuck |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 600 / 600 | 99.5 | 173.5 | 96.5 | 16,080 | 113 | 0 |
| Medium | 600 / 600 | 97 | 160.5 | 101.5 | 17,490 | 287 | 0 |
| Hard | 600 / 600 | 90 | 160 | 134 | 20,653 | 576 | 0 |

All 54,223 respawns passed the team, visibility and 5.5 m enemy clearance checks. One Medium bot in The Vault died within three seconds and less than four metres of travel. In the replay of team deathmatch seed `504402`, the bot left cover, fired ten shots and died after 2.45 s. No early deaths within four metres of travel went unanswered.

The initial run caught two problems on High Relay. In capture the flag seed `503416`, a flag slipped below the lip of the fort while the carrier was still standing on the deck. In team deathmatch seed `307406`, a narrow ledge caught a bot behind the sandbags. The flag now lands on the supporting surface and the sandbags sit flush with the outside of the fort. Both seeds and the full run passed after the fixes. Stuck means a living player recorded no steps or shots for over six seconds.

The [playtest tool](../../tools/playtest.ts) reproduces a group of 120 matches with `node tools/playtest.ts 8 900 5 results.json --difficulty medium`. Change the player count and difficulty for the other groups.

## Bot difficulty

The calibration and match results below were recorded on the compact plans before expansion.

Medium is the default. Each level changes the time to react to a newly visible opponent, how quickly aim follows a moving target, turn speed, aim error, rifle bursts and strafing. The profiles in [bots.ts](../../src/bots.ts) use the same health, weapon stats, sight and hearing checks, navigation and objective rules.

| Level | Reaction delay | Tracking time constant | Rifle burst / pause | Median first shot | Hits on moving target |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 650–990 ms | 125 ms | 340 / 460 ms | 0.85 s | 34% |
| Medium | 440–760 ms | 78 ms | 560 / 410 ms | 0.63 s | 46% |
| Previous | 290–610 ms | Instant | 730 / 350 ms | 0.53 s | 59% |
| Hard | 270–550 ms | 35 ms | 720 / 340 ms | 0.43 s | 63% |

The last two columns measure 128 seeded R30 encounters per profile in The Vault. The shooter stayed in place and the target strafed up to 1.38 m either side of center at a starting distance of 10 m. Each trial ran for up to four seconds or until elimination. The first shot also depends on alignment and the weapon's firing cycle.

### Head-to-head matches

The previous controller is from `0324d62`, the environment pass below. Each pairing played 100 one-on-one free-for-alls and 100 two-on-two team deathmatches. Each mode used ten seeds per arena and exchanged starting sides for every seed. The kill share is the left profile's kills divided by the total kills in that pairing.

| Pairing | Kills | Left profile's share |
| --- | ---: | ---: |
| Easy vs Medium | 1,446 to 3,494 | 29.3% |
| Medium vs previous | 2,299 to 3,452 | 40.0% |
| Hard vs previous | 3,397 to 2,492 | 57.7% |
| Hard vs Medium | 3,476 to 1,854 | 65.2% |

Medium earned under half the kills against the previous bots on each of the five maps. Hard earned over half on each map. These matches establish the relative order for bot opponents. Human playtesting will tell us how the steps feel.

### Full matches at one level

Each level played eight seeds for every combination of five maps, three modes and two through six players. Durations are median simulated seconds by mode.

| Level | Finished | Free for all | Team deathmatch | Capture the flag | Respawns | Deaths within 3 s | Stuck |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 600 / 600 | 85 | 142 | 60.5 | 15,691 | 244 | 0 |
| Medium | 600 / 600 | 79 | 132 | 70 | 17,424 | 474 | 0 |
| Hard | 600 / 600 | 73 | 124.5 | 83 | 19,717 | 820 | 0 |

Across 52,832 respawns, no bot spawned in enemy sight or within 5.5 m of an enemy. Two early deaths occurred before the bot travelled four metres, one on Medium and one on Hard. Both had fired. The stuck check flags a living bot after six seconds without a step or shot.

An earlier Turbine replay (Easy, six players, seed `600415`) hit the 900 s cutoff when the two flag carriers kept changing direction near base. Carriers now commit to recovering their own flag, and defenders make space to fire when intercepting at close range. The [regression test](../../tests/bots.test.ts) covers this encounter.

To repeat the full 1,800-match run in PowerShell, use the following loop.

```powershell
foreach ($level in 'easy', 'medium', 'hard') {
    foreach ($size in 2..6) {
        node tools/playtest.ts 8 900 $size --difficulty $level
    }
}
```

## Second environment pass

This run covers the [revised layouts](README.md) with eight seeds for every combination of arena, mode and room size. On Switchyard the taller loads now sit clear of the rails. The sightline check found that the raised dock could see two starting positions. Moving each one 1.52 m north behind the load closed those angles while keeping the exit open. The results below use the corrected starts.

| Arena | Finished | Respawns | Closest enemy | Deaths within 3 s | Also travelled under 4 m | Stuck |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| The Vault | 120 / 120 | 3,688 | 6.82 m | 195 | 0 | 0 |
| Spillway | 120 / 120 | 4,156 | 8.00 m | 121 | 0 | 0 |
| Switchyard | 120 / 120 | 3,664 | 11.03 m | 103 | 0 | 0 |
| Turbine | 120 / 120 | 3,406 | 8.88 m | 124 | 0 | 0 |
| High Relay | 120 / 120 | 3,896 | 5.80 m | 128 | 0 | 0 |
| **Total** | 600 / 600 | 18,810 | 5.80 m | 671 | 0 | 0 |

All 18,810 respawns cleared the visibility and proximity checks. Every team respawn stayed on its own side. The simulation never needed the extended shield. The longest round took 547 simulated seconds. Of the 671 early deaths (3.57% of respawns), 7 ended within four metres of the starting point. Every early death followed at least four metres of travel.

Blue won 119 of 240 even team rounds. The larger team won 155 of 160 uneven team rounds. These are bot results. The eight seeds per combination give a useful check on routes and spawn placement, with limited evidence about competitive balance.

The [reproduction commands](#reproduce-the-run) below apply to this pass too. The local build and simulation used Node 24.22.3. Separate headless browser checks covered all five environments, including rendered sightlines, spawn floors and initial views.

## Earlier layout baseline

These tests use the same 60 Hz simulation, damage model, bot controller and collision geometry as the game. The table covers 600 seeded bot matches across all five maps, all three modes, room sizes from two to six and eight seeds per combination. The limit of 900 simulated seconds is a test timeout. Live games use the score goal.

| Players | Finished | Respawns | Closest enemy at respawn | Deaths within 3 s | Also travelled under 4 m | Also had not fired |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | 120 / 120 | 2,930 | 9.06 m | 123 | 0 | 0 |
| 3 | 120 / 120 | 2,793 | 7.76 m | 143 | 0 | 0 |
| 4 | 120 / 120 | 3,995 | 7.09 m | 101 | 0 | 0 |
| 5 | 120 / 120 | 3,728 | 6.91 m | 134 | 0 | 0 |
| 6 | 120 / 120 | 5,354 | 6.82 m | 174 | 0 | 0 |
| **Total** | **600 / 600** | **18,800** | **6.82 m** | **675** | **0** | **0** |

This run uses the current acceleration, braking and arcing GL2. No team respawns were on the wrong side. No respawns had a visible body probe or an enemy within 5.5 m at placement. None required the extended protection fallback. No living bot went six seconds without a step or shot. The longest round lasted 484 simulated seconds.

**Fast deaths still happen.** The 675 early deaths amount to 3.59% of respawns. All those players travelled at least four metres. Seven ended up within four metres of where they started.

| Map | Matches | Respawns | Deaths within 3 s | Pickups taken |
| --- | --- | --- | --- | --- |
| The Vault | 120 | 3,688 | 195 | 1,180 |
| Spillway | 120 | 4,156 | 121 | 1,014 |
| Switchyard | 120 | 3,518 | 98 | 1,303 |
| Turbine | 120 | 3,406 | 124 | 1,242 |
| High Relay | 120 | 4,032 | 137 | 1,987 |

In the 160 team matches with an odd number of bots, the larger team won 155. Match setup offers the host a shortcut to add enough bots to even out the teams. It leaves deliberately uneven and human-only groups available.

### Even-team follow-up for the earlier layout

A second sweep used 32 seeds per combination for sizes 2, 4 and 6. The first eight overlap with the table above, so the two runs must be read separately. The 960 team matches split as follows.

| Arena | Blue wins | Red wins |
| --- | --- | --- |
| The Vault | 94 | 98 |
| Spillway | 95 | 97 |
| Switchyard | 91 | 101 |
| Turbine | 89 | 103 |
| High Relay | 98 | 94 |
| **Total** | **467** | **493** |

All 1,440 matches finished, including 480 free-for-all rounds. Across 49,899 respawns, zero starts were offside or immediately visible to a living enemy. The closest opponent was 5.58 m away. There were 1,551 deaths in the first three seconds after respawning. Only one occurred before the player travelled four metres. That bot had fired, ending protection. The case was The Vault TDM with two bots, seed 227402.

## Reproduce the run

For the second environment pass, use revision `0324d62`. On the current version this command uses Medium. The [difficulty comparison](#full-matches-at-one-level) above runs all three levels. From the project directory, use the pinned Node version and run the following PowerShell loop. Each command prints the match results. An optional fourth argument saves the detailed results and seeds to JSON.

```powershell
foreach ($size in 2..6) {
  node tools/playtest.ts 8 900 $size
}
```

An individual example with detailed output is `node tools/playtest.ts 8 900 2 results-2.json`. For the follow-up, substitute 32 for 8 and run only sizes 2, 4 and 6. The runner lowers its process priority where supported. It requires no browser, network or audio. The simulation counts respawns separately from opening starts.

- `offside` checks the new location against the authored starts for the player's side.
- `exposed` checks head, torso and edge samples from living enemies' eye positions regardless of their facing.
- `close` counts enemies within 5.5 m at placement. `pressured` counts placements with the extended shield.
- `early` counts deaths within three seconds. `nearby` also requires less than four metres of displacement. `camped` uses actual path length under four metres. `unanswered` is the subset of those short paths where the player never fired.
- `stuck` counts six-second periods without movement sounds or shots while alive.

The [unit tests](../../tests/spawns.test.ts) separately force a siege and a pre-aimed exit. The simulation uses finite body probes and its bots have a reaction delay and limited vision. It cannot rule out every angle, network timing issue or coordinated human spawn trap. In human testing, watch both exits of a flag room at once and try holding the first corner beyond the protected area.
