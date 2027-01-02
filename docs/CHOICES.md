# Choices made while the owner was away

Each one is its own commit, or a value in one place, so it can be swapped.

| What | Chosen | To swap it |
|---|---|---|
| GameRelay | Not used. Free plan is 16 players and 10 GB a month, this game sends about 1 GB an hour with three friends | Would replace `net/connection.js` and `net/send.js` only |
| New clown and gas mask soldier | Both made from the vinish.dev models, he approved the pictures. Mister Grin and the other bosses keep their looks | `outfit` in `render/people/body.js`, clothes in `tools/costumes.py` |
| Sights of the odd guns | Rivet and Hammer: a steel window with a red dot. Jester, Ironside, Gale, Hollow, Kettle, Thorn: a brass ring with a cross and a red dot. Gale's horn is smaller, so you see over it | `aim` in `data/gunspecs.js` |
| The hidden round | Called Never ending and Lost count. "Beat it" is the round door under the big top, the last step there is. An achievement that names a round waits until the end too. Never ending also has no sound when the round changes | `unknown` in `core/state.js` |
| Blood moon | Two brutes in the whole round up to round 9, three after that, one more with three or four players, never more than two at once, from round 5 on. Never the same twist twice in a row, never on a gas mask round or during a boss. With Never ending it is a surge of 40 seconds, every one to two minutes from round 3 on. Also a button in the mod menu | the top of `zombies/bloodmoon.js` |
| Crawlers | The same zombie with torn legs, no other model (January 1, 13:06). One leg off at the thigh, one below the knee. Made by `tools/zombies.py` as other triangles on the same points and cloth, so the change costs nothing | `torn` in `render/people/horde.js`, `halve` in `render/people/body.js` |
| Ordinary zombies | Three: nurse, butcher, sack. Everywhere, equally often, on the front too | `PLAIN` in `render/people/horde.js` |
| Where shots count | Balls on the bones: head, chest, hips, knees, feet, elbows, hands. A hand in front of a face does not save it. Bosses as before | `PARTS`, `targets`, `struck` in `player/shooting.js`, check `tests/aim.mjs` |
| Four players | Four soldiers, everybody picks in the lobby, two can pick the same. No abilities | `SOLDIERS` in `data/soldiers.js` |
| Soldier models | Built on the bodies the game already has, so every move and gun still fits. No downloaded models | `render/people/soldiers.js` |
| Gatekeeper's armor | About 17 lamp hits or 14 s alone, 12 hits or 9 s with a full upgrade, a bit more with friends. Other fire takes a tiny bit | `HIT`, `BURN`, `LAYERS` in `zombies/plates.js` |
| Frying pan and shovel | A pan on every map, the shovel is the one you dig with. Both for the whole game | `data/blades.js` |
| Bleeding out | Perks are gone unless the host's rule is keep. The drop gives half of them back (rounded up) and all guns. 2 minutes once you are up. When the whole team falls everybody leaves one | `economy/graves.js` |
| Attachments | Kills per gun: 30, 120, 60, 180, 90, 150. Not in a mod menu game | `data/fittings.js` |
| Nutcase | The first set is free when you build him, a refill is 3,000 | `cost` in `quests/builds.js` |
| Storm coil | 3 s to charge, 3 jumps of 6 m at 60% each | `hold`, `jump` in `data/guns.js` |
| Power switch | The lever lies in one of three spots in your house, picked per game | `LEVERS`, `BOXED` in `data/finds.js` |
| Timer | Off at the start. Names a step only once it is done, unless the help is on | `ui/stopwatch.js`, `quests/clock.js` |
| Woods in a room | Furniture picks one of five woods by where it stands | `carpenter` in `render/woods.js` |
| Achievements | 51, 13 secret. Not in a game where anybody touched the mod menu, and you must have been there for at least half of the rounds | `data/feats.js`, `fair` in `player/feats.js` |
| Camos | 7 per gun (25, 75, 150, 250 kills, 40 and 100 headshots, gold at 400 and 150), 17 from achievements | `data/camos.js`, the paint in `render/camo.js` |
| Recoil | One and a half times what it was, about half settles by itself | `KICK`, `SETTLES` in `player/feel.js`, `sway` in `ROLES`, `data/guns.js` |
| What guns are for | Small ones weaker far away, heavy bullets stop, machine guns go through two | `ROLES` in `data/guns.js` |
| What the workshop changes | 21 guns get something of their own | `TRICKS` in `data/upgrades.js` |
| Losing the connection | The game tries to get back in by itself for a minute, and you keep points and perks | `lost` in `net/connection.js` |
| Soul steps | Only the heart of the organ keeps souls | `JARS` in `data/extras.js`, `needs` in `quests/builds.js` |
| Times and places of the new steps | Trees 26 s, cabin 60 s, organ 3, 4 and 5 notes | `data/finds.js` |
| Shovel | Everybody takes their own, for the whole game. New patches every round, at most 7 at once | `DIGNOW`, `DIGODDS` in `data/finds.js` |
| Frogs | One on each of the four maps, all four in one game play the song. No text on the screen: they hum, and croak once for every frog found. Red eyes until touched. The host's song counts | `FROGS` in `data/finds.js`, `quests/frogs.js` |
| Favorite mods | The menu always opens there once something has a star, and on the last page while nothing has one. The order is changed by dragging, without a switch for it | `ui/favmods.js` |
| Your song | A song from your music folder or a single file, kept in the browser, or a web link to a sound file; the last one picked counts. YouTube is gone because of the ads (January 2). Friends are sent the file, up to 25 MB, kept up to 200 MB; bigger or not there yet: they hear the built-in tune | `SENDMAX`, `KEEPMAX` in `audio/ownsong.js`, `net/songshare.js` |
| Trap door | One, in the south west of no man's land. A gun for everybody once, 1,500 points once, max ammo once | `PIT`, `PITGUNS`, `PITPAY` in `data/finds.js` |
| The town's door | Four marks, one on each map, flashlight only. Behind it the cart stops: the town is the next map. Its name is a suggestion: Hollow Creek | `quests/mine.js` |
| How often voices may be heard | His list of January 1: story once a game, down and up every time, small talk rarely | Numbers in `quests/voice.js`, story moments in `quests/cues.js` |
| Jingles and slogans | Jingle one time in three, only you hear it. Slogan every time a perk is bought | `jingles` and `crewTick` in `quests/voice.js` |
| Upgrades | 5,000, 7,500 and 12,000 points for 1.45, 1.9 and 2.45 times the damage. It was one level with 2.2 | `LEVELS_` in `data/upgrades.js` |
| Zombie health | From round 10 on 3.5% more per round on top, no end. Hits 1% harder per round after 20, at most half again | `zombieHp`, `harder` in `economy/rules.js` |
| Smoke rounds | Fog 1.75 times as thick and darker, moon and sky dimmer | `smokeRound` in `render/lighting.js` |
| Bug reports | A prefilled GitHub issue. Friends' reports go to the host first. The project is public, so posts are too | `ui/report.js` |
| Leaves | Cheaper light, looks nearly the same | `needles`, `tuft`, `deadTuft` in `render/materials.js` |
| Difficulty and sliders | Another difficulty resets every slider, also the ones you moved | `newDifficulty` in `ui/tune.js` |
| New modifiers | 23, each one `hasMod('name')` where it acts. Take the line out of the list and it is gone | `MODGROUPS` in `data/extras.js` |
| Archway to the stairs | 2.2 m wide and 2.95 m high instead of a normal door | `o.two` in `house`, `world/maps/home.js` |
| Restart game | Goes to the lobby, not straight into the next round one | `host` in `net/connection.js`, call `launch` there |
| Graphics settings from the main menu | The real street is drawn behind that one page, so you see what a setting does | `streetShows` in `ui/backdrop.js` |
| Stairs or ladder | Ladder and attic in the houses at (50, -45.6) and (-29, 6), stairs in the other three | `attic: true` in the house's line, `world/maps/home.js` |
| The six hardest camos | 800 kills, 350 headshots, 1,000 kills, 1,200 kills and 300 headshots, then Golden Boy on 10 and on 20 guns | `data/camos.js`, `gold20` in `data/feats.js` |
| Funland's gates | Seven, 750 to 1,500 points. The front court and the midway stay free | `LINES` in `world/maps/funland-more.js` |
| Strongbox | 20 souls, more with friends, ten more every time, two different power ups | `JARS` in `data/extras.js`, `jarTick` in `quests/souls.js` |
| Rooms under the front | Mess, washroom, records, cold room. No doors to buy | `frontMore` in `world/maps/front-more.js` |
| Stairs in the ring | Walking to the bottom takes you into the mine, no key to press | `tick` in `quests/mine.js` |
| Elemental effects | Read as one hit in 200. Boom Bullet Snuff too. The Fireworks modifier stays at one in ten, because that is what you pick it for | `ELCHANCE` in `data/extras.js` |
| Wonder weapons and tough zombies | One shot up to three times Normal health, two shots from there to the end of the slider. Brutes and bosses as before | `wonderShare` in `economy/rules.js` |
| Organ pipes | No special gun: hits closer together than 0.14 s are one, on the same pipe 0.3 s | `quests/pipes.js` |
| Gas mask soldiers | Vanish every 10 to 17 s instead of 3 to 5.5, never two within 2.5 s | `vanish` in `zombies/host.js` |
| Pies | Blind for 0.7 to 1.5 s, then they fall over | `quests/pies.js` |
| Cold Snap and 48 shots | It is a stream, so a unit of ammo is five puffs: about 4 seconds a clip, 17 seconds in all | `sip` in `data/guns.js` |
| Friends | Both have to say yes. Nobody sees where you are before that. No code is made until you open the page | `net/friends.js` |
| Small switches on the screen | Everything starts as it was. Names over friends stay when one is down, so nobody is lost. Gameplay is never behind a switch | `GROUPS` in `ui/little.js` |
