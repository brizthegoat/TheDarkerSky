# Choices made while the owner was away

Each one is its own commit, or a value in one place, so it can be swapped.

| What | Chosen | To swap it |
|---|---|---|
| GameRelay | Not used. Free plan is 16 players and 10 GB a month, this game sends about 1 GB an hour with three friends | Would replace `net/connection.js` and `net/send.js` only |
| Four players | Four coat colors by seat, no abilities | `COATS` in `player/avatars.js` |
| Losing the connection | The game tries to get back in by itself for a minute, and you keep points and perks | `lost` in `net/connection.js` |
