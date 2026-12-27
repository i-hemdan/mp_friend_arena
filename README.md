# Sublevel

**[Play Sublevel in your browser](https://i-hemdan.github.io/mp_friend_arena/)**

Use a desktop browser with a mouse and keyboard. Choose **Solo play** to fight bots or defend against raiders in **Holdout**. To play with friends, choose **Create lobby → Copy link**. Share that link before or during the match. Each friend can choose a callsign and click **Join lobby**. Guests who leave can use **Rejoin** on the main menu. Keep the host tab open while playing.

Sublevel is a keyboard-and-mouse shooter built with TypeScript, Three.js, Vite and PeerJS. [Six competitive arenas](docs/art/arenas/in-game.md) span a bank vault, a dam, a freight terminal, a generator hall, an alpine relay station and a luxury hotel. [Holdout](#holdout) has three dedicated maps for solo and co-op defense. The articulated characters and five weapons share original Image Gen reference art and material sheets.

| [Last Stop](docs/maps/metro.svg) | [Sun Court](docs/maps/court.svg) | [Stormwatch](docs/maps/storm.svg) |
| --- | --- | --- |
| ![A train at the platform](docs/art/arenas/metro-game.jpg) | ![The sanctuary canopy](docs/art/arenas/court-game.jpg) | ![A helicopter on the rescue deck](docs/art/arenas/storm-game.jpg) |

## Run locally

Use Node **26.15.1**, pinned in [.nvmrc](.nvmrc). On Windows with NVM installed, use a fresh PowerShell window in the project directory.

```powershell
nvm use 26.15.1
npm ci
npm run dev
```

Skip the first two commands if the pinned version is already active and dependencies are installed. Open the URL Vite prints in a desktop browser with WebGL 2 and pointer lock.

- **Solo play** runs in this tab without PeerJS. In competitive modes, face one to five bots. In Holdout, start alone or add up to five allied bots.
- **Create lobby** generates a six-character invite code. Click **Copy link** for a ready-to-join URL, or click the code itself to copy just the six characters. The host selects the map, mode, bot count and any team assignments. Up to six participants can play. Joining humans take priority over bots. Set bots to zero to leave every seat for humans. Raiders have their own slots. When teams are uneven the host can add enough bots to balance them in one click.
- **Join lobby** accepts a code, or a shared link fills it in for you. Click **Enter arena** when ready. Each round waits for the starting players to enter. A late join never pauses the match.
- **Esc → Copy link** lets anyone in a multiplayer match invite a friend. The host can also end the round and return everyone to the lobby.
- Click **Routes** on the floorplan to expand the tactical view. It includes cover, spawns, bases, direct routes, flanks, sightlines, vantages and weapon locations.

## Bot difficulty

Select **Easy**, **Medium** or **Hard** below the bot count. The game starts on Medium and remembers your last choice in this browser. In solo play, press **Esc** to change the level mid-round. Your score, inventory and map stay intact. Hold **Tab** to check the current level while bots are playing.

| Level | What to expect |
| --- | --- |
| Easy | Slower turns and short rifle bursts. Change direction to throw off their aim. |
| Medium | Steady tracking and longer bursts. Use cover between peeks. |
| Hard | Fast reactions, tighter aim and more lateral movement. Break line of sight and attack from another angle. |

In a private lobby, the host sets one level for both teams before each round. Guests can see the selection. With zero fill bots, **Stand-in bots** sets the level for bots covering disconnected players.

Competitive difficulty keeps movement limits, weapons, damage, health, hearing, sight checks and objective rules constant. In Holdout, the level also sets raider damage and allied bot skill. Easy pairs slower attackers with Medium allies. See the [bot playtest results](docs/maps/playtests.md#bot-difficulty) for the tuning measurements.

## Portable build

Run `npm run build:portable` to create **builds/Sublevel.html**. Open the file directly in desktop Chrome or Edge and choose **Solo play**. The game includes all nine maps, fonts, artwork and sounds in the file, so bots work offline. For a lobby, everyone needs internet access and the same game version. Share the six-character code when playing from a local file.

For a website, run `npm run build` and serve the contents of `dist/` together. The hosted version supports invitation links.

## Rejoining and joining late

- **Lost your connection or closed a tab?** Open the game in the same browser profile and click **Rejoin**. You can also reopen the original link or enter the same code. Before kickoff, a guest can rejoin as long as the lobby has room.
- **During a round**, a bot takes over when the host detects a guest has left. The guest gets 60 seconds of exclusive access to that character. After that, they can still reclaim it until someone else takes it. A new round releases old reservations.
- **Joining mid-match?** Click **Enter arena** to take over a fill bot or an available stand-in. When no bot is available and fewer than six characters are playing, the host adds a new player on the smaller team, at a free-for-all spawn or alongside the Holdout squad. Only defenders can fill or give up a seat in Holdout. A full match with reserved spots shows a countdown. Click **Try again** to check for a free spot without entering the code again.
- **A takeover continues the bot's life.** The team, position, health, weapons, score, flag and respawn timer all carry over. The bot keeps playing until you enter, so they can change while you're away.

The game saves a private rejoin key for each of your six most recent guest lobbies in this browser for up to 24 hours. Invite links contain only the public room code. Hiding the shortcut leaves the key available through the link. A different browser or cleared site data counts as a new player. The host tab runs the match, so closing or refreshing it ends the room.

## Modes and rules

| Mode | Win condition |
| --- | --- |
| Free for all | First player to 10 kills |
| Team deathmatch | First team to 25 kills |
| Capture the flag | First team to 3 captures |
| Holdout | Clear all 9 waves, including the Warden and his escort |

Touch the opposing flag and bring it to your base while your own flag is home. A carrier moves 9% slower and can still shoot. Death drops the flag. A bot covering for a disconnected carrier keeps the flag. Defenders return a dropped flag by touching it. Attackers can pick it up again. Untouched flags return after 15 seconds.

Friendly fire is off. Health regenerates at 20 HP/s after 4.5 seconds without damage. Competitive team respawns stay on their side. Firing, taking a weapon or stealing a flag ends spawn protection. The [floorplan notes](docs/maps/README.md) and [playtest results](docs/maps/playtests.md) explain how the game handles a camped base.

### Holdout

Choose **Solo play** or **Create lobby**, then **Holdout**. One to six defenders share a reserve of three lives plus one per starting player. A death uses one reserve. With none left, a fallen player can watch a surviving teammate and use **Space** to change views. If the squad clears the wave, everyone returns. Losing the last defender with no respawns pending ends the match.

- Human defenders start with **100 HP and 100 overshield**. Damage drains the cyan bar first and any excess reaches health. The shield recovers at 40 points per second after 2.25 seconds without damage. Health starts after 4.5 seconds at 20 HP per second. A new hit restarts both timers. Firing and picking up a weapon end brief spawn protection but leave the overshield intact.
- Each kill restores 20 HP, up to 100. Each clear restores health, shield, ammunition and pickup pads. Waves 3 and 6 give the squad a longer break and at least three extra lives.
- Watch for the gold shoulder plate and raised arm. Killing a captain interrupts its squad’s advance. Nearby recruits scatter while regulars cover the withdrawal. The [raider lineup](docs/art/arenas/in-game.md#raiders) shows the warning poses for marksmen and the wave-nine Warden.
- Lights, sounds and red markers announce an approach. The final two raiders are marked. A teammate taking over a fill bot inherits its health and starts with an empty shield. A returning player keeps the state of the body their stand-in was controlling. Use the same build for everyone in a lobby.

Only these maps appear in Holdout. The competitive modes use their own six arenas, including [The Grand](docs/art/arenas/in-game.md#06--the-grand).

| Map | First move |
| --- | --- |
| [Last Stop](docs/art/arenas/in-game.md#h1--last-stop) | Leave the west ticket booths for a long shot down the platform. Watch for the freight team under the transfer bridge. |
| [Sun Court](docs/art/arenas/in-game.md#h2--sun-court) | Face north from the sanctuary. Watch the aqueduct on the left and the tombs on the right. The GL2 waits by the cistern. |
| [Stormwatch](docs/art/arenas/in-game.md#h3--stormwatch) | Leave the north hangar and take a pier. Cross the high bridge to the other side or fall back behind the helicopter. |

## Controls

| Input | Action |
| --- | --- |
| WASD and mouse | Move and look |
| Left mouse / hold right mouse | Fire / aim |
| Shift while moving forward | Sprint |
| Space | Jump or get up from a toggled low stance |
| C | Toggle crouch |
| Z | Toggle prone |
| Q or mouse wheel / 1 or 2 | Switch weapons / select slot |
| E | Take or refill a weapon at a pad |
| R | Reload |
| Hold Tab | Show scores |
| Esc | Pause solo or open the live match menu |

Settings save mouse sensitivity, field of view, master and announcer volume, camera shake, head bob and weapon sway in this browser. Each motion slider can go to zero. With reduced motion enabled in the operating system, all three start at zero until you choose a value. Callsign, map and mode are also saved.

## Weapons

Every life starts with the R30 in slot 1 and the K12 in slot 2. Both have unlimited reserve ammunition. Press **E** near a ready pad to replace the active weapon or refill the matching one. Empty special weapons revert to a starter once their reserve runs out. A ring on the empty pad shows recharge progress.

| Weapon | Role | Magazine + reserve | Pad recharge |
| --- | --- | --- | --- |
| R30 | Automatic rifle for medium range | 30 + ∞ | Starter |
| K12 | Accurate sidearm with high headshot damage | 12 + ∞ | Starter |
| Pump | Pump-action shotgun with ten pellets and strong range falloff | 6 + 12 | 18 s |
| Scout | Bolt-action rifle with a 3.25× scope | 4 + 6 | 27 s |
| GL2 | Twin-barrel grenade launcher with an arcing shot, impact blast and self-damage | 2 + 2 | 36 s |

Aim a little above distant targets with the GL2. Its round drops as it flies and detonates on contact. Cover blocks the blast. Dropped weapons tumble away when players fall. Only weapons on pads can be picked up.

**Read a hit** by the marker and its sound. White ticks mean a body hit. Gold with a chevron means a head hit. Doubled red ticks confirm a kill. A pale shield means the target still has spawn protection and took no damage.

[See the weapon gallery and combat frames](docs/art/README.md).

## Stealth and movement

Movement ramps up over the first few steps of the simulation, with faster braking and direction changes. You can jump for about 90 ms after leaving an edge or queue a jump up to 120 ms before touchdown. Landing weight follows impact speed. Aiming steadies the weapon.

Crouching and going prone lower the camera, change hit volumes and reduce weapon spread. Prone leg hit volumes follow the floor and stop at walls. Steps depend on distance travelled and the material underfoot. Concrete, metal, timber and gravel each have several takes. Prone movement blends in a cloth shuffle.

| Movement | Speed | Maximum step range |
| --- | --- | --- |
| Sprint | 7.8 m/s | 18.88 m |
| Walk | 5.45 m/s | 16 m |
| Crouch | 2.75 m/s | 7.5 m |
| Prone | 1.4 m/s | 3.8 m |

Sound fades with distance and is muffled behind cover. Bots use the same falloff to investigate movement. They also react to shooting. They need a clear view within their forward arc to fire. A flag carrier is marked for both teams.

## Combat audio

[Listen to the 10-second stereo preview from The Vault](docs/combat-preview.wav). It starts with incoming fire and includes all five weapons, a grenade blast and a landing on metal.

Each weapon has a distinct report. Close passes create a directional crack along the travelled segment. A shotgun volley produces at most one near miss and one environmental strike. Metal can ring or ricochet, concrete chips, timber splits and gravel absorbs a shot. The first floor contact triggers each casing sound. Gunshots crossfade into distant reports, walls filter them and the room reflections change under the bridge and indoors.

The game ships with 56 sound effects, including eleven [environmental sounds](docs/audio.md#arena-sounds), plus 42 [announcer lines](docs/audio.md#announcer). The announcer reacts to rapid kills, sprees, revenge, shutdowns, last-second flag defense, match point, incoming heavies and wave clears. **Settings → Announcer** adjusts speech independently under the master volume. No audio service runs during play.

## Hosting

The [Pages workflow](.github/workflows/pages.yml) tests the game and publishes the static contents of `dist/` on pushes to `main`. Only the deployment job receives permission to publish. See [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) and [Vite's relative base](https://vite.dev/guide/build.html#relative-base) for deployment details.

Use the [public game](https://i-hemdan.github.io/mp_friend_arena/) to create a room for friends. Invite links carry only the lobby code in the URL fragment and use the address where you opened the game. A link from `localhost` points to the recipient's own machine.

Refresh the game on every device and create a new room after updating. The breached strongroom and the open wagons change movement and shot collision. This build uses a new room prefix so older clients cannot join with a different floorplan.

The host tab runs a 60 Hz simulation. Guests send input, predict local movement at the same fixed step and receive authoritative snapshots. Guest jumps follow a full local arc while the host confirms takeoff. Movement prediction stops when updates stall. Both browsers must use the same game version. Each guest receives fresh shot paths on the reliable data channel. Smoke, spent brass and falls are cosmetic and run on each client. The game has no dedicated application server. You can also serve `dist/` from a different HTTPS host, including a project subdirectory.

Keep the host tab active. Leaving as host ends the room. The public PeerJS signalling service helps browsers establish WebRTC connections. Some network configurations may prevent a direct connection. There is no host migration or dedicated relay configured by this project.

## Verification

| Command | Purpose |
| --- | --- |
| `npm test` | Type-check tools and run simulation, physics, spawning, audio and protocol tests |
| `npm run build` | Type-check the game and create the static site in `dist/` |
| `npm run build:portable` | Create the self-contained game in `builds/Sublevel.html` |
| `node tools/browser.ts --portable` | Check the portable file with networking disabled after building it |
| `npm run preview` | Serve the production build locally |
| `npm run plans` | Regenerate all nine SVG floorplans from the live geometry |
| `npm run previews` | Render map thumbnails for setup using headless Chrome. Pass map IDs after `--` to select a subset. |
| `npm run playtest:holdout -- 12` | Simulate twelve seeded runs per Holdout map, difficulty and squad size (1, 3, 6) |
| `npm run playtest -- 8 900 6 --difficulty hard` | Run eight simulations per competitive map and mode with six Hard bots and a 900 s cutoff. Omit the flag for Medium. |
| `npm run test:browser` | Test the production build and stage combat with the live modules in muted headless Chrome |
| `npm run test:browser -- --peers` | Also test invite copying, rejoining, live spawn, refresh, bot takeover and rematches with three isolated clients |
| `node tools/browser.ts --published --peers` | Run the solo and three-client checks against the public Pages site |

The browser suite uses an installed Chrome or, with `$env:ARENA_BROWSER='msedge'`, Edge. Its temporary profiles use software rendering, muted audio and an in-page pointer-lock substitute. Test input stays inside the headless pages. Only the optional peer check uses public signalling. The published check also needs access to the game site.

## Source guide

- [Maps](src/maps/index.ts), [renderer](src/environment.ts) and [physics](src/physics.ts) share the measured level plans.
- [Rules and tuning](src/rules.ts), [match simulation](src/game.ts), [spawn selection](src/spawns.ts), [objectives](src/objectives.ts), [waves](src/holdout.ts), [announcer events](src/announcer.ts) and [weapons](src/arsenal.ts) run on the host or in the solo tab.
- [Bots](src/bots.ts) use [navigation](src/navigation.ts) and [acoustics](src/acoustics.ts). [Audio](src/audio.ts) handles playback and spatial mixing.
- [View](src/view.ts), [model kit](src/models/kit.ts), [first-person animation](src/models/firstPerson.ts), [camera motion](src/motion.ts), [effects](src/effects.ts), [debris and falls](src/loose.ts) and [HUD](src/hud.ts) render the match.
- [Setup](src/setup.ts), [room](src/room.ts), [player slots](src/seats.ts), [rejoin keys](src/tickets.ts), [input and timing](src/play.ts), [guest movement](src/prediction.ts) and [menus](src/main.ts) handle the session.
