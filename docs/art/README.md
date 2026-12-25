# Sublevel art references

The [in-game gallery](arenas/in-game.md) shows all five environments and their textures. The [concept gallery](arenas/README.md) pairs each map’s floorplan with overhead and player-view artwork.

The player, equipment and objectives use four original Image Gen sheets. The operative follows the [title illustration](../../public/cover.png). The two starter weapons use the original side elevations, with new working parts and furniture. The three pickup silhouettes and their projectile are hand-modelled in TypeScript using the generated field materials.

| Reference sheet | Models | How the game uses it |
| --- | --- | --- |
| [Operative](operative.png) | Olive free-for-all operative, red and blue team variants, first-person sleeves and gloves | A shared articulated rig with lofted limbs. Visor, chest panels, pouches, knees, boots and glove patches use regions of the sheet. |
| [Standard issue](standard.png) | R30 and K12 | Side elevations supply contours and UVs. Mounted sights, vent details and grip shapes have depth. Lettering has a separate reverse-face patch. |
| [Field materials](field.png) | All five weapons and the GL2 round | Blued steel, brushed steel, walnut, olive paint, brass and checkered rubber. The atlas has six 512 × 512 tiles. Barrel bands use mirrored wraps and carved parts map their faces and edges separately. |
| [Objectives](objectives.png) | Red and blue flag stands, moving flags, octagonal weapon pads | Flag fabric and the pad top are mapped to the sheet. A separate ring shows recharge progress. |

The first-person view, the pickup, the dropped weapon and another player's hands share the same weapon geometry and paint. The models are generated from TypeScript at runtime and cached by part. No external model viewer or server is needed.

The [geometry kit](../../src/models/kit.ts) combines rigid parts by material, with separate cloth, camouflage and worn edge finishes. [Profiles](../../src/models/profiles.ts) deals with caps and bevels separately to avoid dragging the side artwork across the edges. The reference images are also runtime texture atlases. Preserve the source pixel dimensions and update the UV coordinates when replacing them.

## In-engine gallery

Each row shows the same Three.js model from the side and at an angle. From the top, the R30 uses a folding stock, the K12 a stainless slide, the Pump a wooden fore-end, the Scout a telescopic sight and the GL2 two short launch tubes. Framing varies to show detail.

![The five rendered weapon meshes](weapons.jpg)

The same rig stands, crouches and goes prone in the three colour variants. The limbs follow the weapon mounts, and the prone body adjusts to slopes and nearby walls.

![Free-for-all operative standing, blue operative crouching and red operative prone](stances.jpg)

| Map | Earlier greybox captures |
| --- | --- |
| The Vault | [Pump at the blue flag](flag.jpg) |
| Spillway | [R30 under the deck](underpass.jpg) and [GL2 on the bridge](bridge.jpg) |
| Switchyard | [Scout at a contested pad](freight.jpg) |
| Turbine | [Looking down from the gallery](gallery.jpg) |
| High Relay | [Approaching the central fort](fort.jpg) |

## Combat in the renderer

| Frame | What to look for |
| --- | --- |
| [R30 firing](carbine.jpg) | Aperture sight, flash and gold head marker |
| [Metal strike](impact.jpg) | Sparks, muzzle smoke and an ejected case |
| [Pump hit](knockback.jpg) | The victim falls away while the released weapon spins independently |
| [Grenade detonation](blast.jpg) | Expanding flame, illuminated cover and the double kill marker |

## Generation prompts

These are the source prompts for the four active sheets.

### Operative

> Create a NEW 3D game art character turnaround reference sheet for modeling the original Sublevel operative shown on the cover art. Landscape 3:2. Same man, no gun. Neutral soft light, plain flat mid-grey studio background, no shadows, no lettering, no panels. Three consistent fully textured medium-low-poly 3D game mesh views, head to toe FRONT, SIDE, BACK in standing A pose, arms slightly out, feet apart. Human realistic proportions about 7.5 heads tall, adult, athletic but not hulking. A classic early 2000s Xbox/PS2 spy action game look with expertly painted weathered diffuse maps, edge wear, ambient shadows, precise angular forms and strong silhouette. Keep close fitting black fabric hood, angular bright orange reflective goggles, green rectangular ear defenders with black headband and microphone, olive green camo fatigues, black body armour, square magazine pouches on front, twin orange down chevrons on both upper arms and back, dark rubber black gloves, belt, knee pads, heavy black boots. No helmet. At the right edge also show isolated larger detail of black padded knuckle glove attached to green sleeve holding a simple grip as seen from the player's eye. Keep soldier hands anatomically accurate. We need a clear blueprint of this exact outfit for creating a game asset. No text, no weapons, no other people, no scene.

### Standard issue

> Original game weapon concept sheet of the TWO STANDARD ISSUE ARMAMENTS, clear orthographic left-facing side profile and matching 3/4 rear perspective like a first person game view in two tidy columns. Top row, a compact 30 round near-future assault rifle called R30, about 75 cm long, faceted steel body and vented boxy moss-green foregrip, gently curved black magazine in front of trigger, canted stock, small orange double stripes, compact raised rectangular open red dot sight with amber tint. Bottom row, a chunky dark-steel sidearm called K12 with chamfered silver upper slide, 5 rear slide grooves, sunken dark side cutout, copper barrel, textured dark grip, two amber rear sight dots, orange stamp K12. Equal space for each gun. Landscape wide isolated production model reference plate, uncluttered solid medium-gray background, clear neutral bright studio lighting, all models fully in frame, no cropping, separate the props with plenty of space. PS2 or original Xbox generation semi-realistic hand-painted hard surface 3D game art with mesmerizing high quality slightly pixelated diffuse texture maps, subtle scratches, shaded bevels, strong readable silhouettes, original bold angular geometry and retro industrial 1999 tactical spy shooter design. No UI, no descriptions, no captions, no real logos, no characters, no hands. No diagrams of internal mechanisms.

### Field materials

> A professional hand painted game art material atlas. Make a clean 3:2 landscape sheet of EXACTLY six SQUARE full-bleed material sample tiles arranged three columns by two rows, touching with absolutely no space or borders, equal squares. All are flat textures viewed straight on, edge to edge, 2D diffuse game color maps for a late 90s industrial spy action game. Top row left to right: dark blued charcoal steel with faint polished blue-grey rubbed scratch highlights; satin brushed satin stainless steel silvery pale grey with soft horizontal streaks and age; richly figured oiled walnut wood, warm reddish brown with dark flowing grain going horizontally. Bottom row from left to right: military olive drab dull green slightly worn painted metal, aged brass golden scratches and tarnished spots with metallized highlights, and dark charcoal black rubber with a very fine embossed diamond checkered grip pattern. The surface art goes all the way from one edge to another edge of the square, no boundary lines. Avoid hard contrast. No objects, no bolts, no glyphs, no letters, no boxes, no corners, no gradients across image. Crisp tactile texture with just enough age. Retro early original Xbox game texture artistry.

### Objectives

> Reference sheet for ORIGINAL early 2000s tactical arena shooter game props. Three original fully textured assets, side by side. Left: a compact CTF team control point with a silver flag pole on an octagonal metal base and a stiff rippling vivid cyan blue rectangular fabric flag with a large white double down chevron icon. Center: show the same flag and base in bright vermilion red. Right: a slightly wider distinct low-profile octagonal beveled steel pickup pad, ankle-high, inset dark metal industrial top with bright golden amber segmented ring glowing light strip and four bright amber dashes on top. A separate smaller top view of this pad below. Two bolts on each support, hand-painted slight weathering. NO holograms. No other models. Clear silhouette, realistic proportions. Landscape wide isolated production model reference plate, uncluttered solid medium-gray background, clear neutral bright studio lighting, all models fully in frame, no cropping, separate the props with plenty of space. PS2 or original Xbox generation semi-realistic hand-painted hard surface 3D game art with mesmerizing high quality slightly pixelated diffuse texture maps, subtle scratches, shaded bevels, strong readable silhouettes, original bold angular geometry and retro industrial 1999 tactical spy shooter design. No UI, no descriptions, no captions, no real logos, no characters, no hands. No diagrams of internal mechanisms.
