# Playtest log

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

## Even-team follow-up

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

From the project directory, use the pinned Node version and run the following PowerShell loop. Each command prints the match results. An optional fourth argument saves the detailed results and seeds to JSON.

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
