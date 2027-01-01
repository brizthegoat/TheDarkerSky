# After 0.52

0.52 is behind the Test button. Never live without his word.

## W1: everybody can go to each map alone
Now there is one `area`, one `walls`, one path grid, one `Z`, and one snapshot for everybody. The plan:
- The host keeps these per map that somebody is on, and runs `hostStep` once for each, switching between them
- Each player has an area of his own (`p.area`). The snapshot a friend gets holds the zombies and drops of his map only
- Sounds, blasts and messages that have a place go only to players on that map
- The first time a map is entered stays as it is: everybody has to be there
- To ask: do the zombies of a round split up over the maps, or does each map get its own?

## To ask him about 0.52
- Is one hit in 200 for the elemental effects too rare?
- Gas mask round: dark enough, and do they still feel special?

## Then
- R6 nicer textures on more things, O8 polish the four maps (ask what bothers him most)
- E the buried town, Hollow Creek: the stairs, the mine and the round door are there, the town is not

## Where the new things are
- Mess tent and vault room: `world/maps/front-tent.js`. The vault door itself: `quests/station9.js`
- Camos: `render/camo.js` (`scales`, `plates`, `ribbon`, `relief`), the glowing core `render/hearts.js`
- The front: `world/maps/front-more.js` (house trims, tunnels, ward, four rooms, what holds things up)
- Funland: `world/maps/funland-more.js` (`LINES` is the whole plan of fences and gates), stairs `ringStairs` in `mine.js`, `PITS` in `world/hills.js`
- Radios: `world/radios.js`. Signs that point: `finger` in `world/props.js`
