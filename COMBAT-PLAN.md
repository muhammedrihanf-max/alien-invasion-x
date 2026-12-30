# Combat, animation and 3D model plan

**Status:** steps 1 (formations), 2 (weapon balance), 3 (attack director and shot shapes), 4 (poses in the art tools, the Heavy and The Void), 5 (enemies), 6 (bosses 5 to 25), 7 (bosses 30 to 50 and the finale), 8 (player ships), 9 (new enemies and allies) and 10 (small models) are built, so all ten steps are done. Not done yet: a test on a real phone. "Today" means the code on 28 December 2026, before these steps. Numbers marked "start" are first values to tune in playtests.

Contents: [1 What is wrong today](#1-what-is-wrong-today) · [2 Rules](#2-rules-for-everything-below) · [3 Enemies](#3-enemies) · [4 Allies](#4-allies) · [5 Player ships](#5-player-ships) · [6 Bosses](#6-bosses) · [7 3D models](#7-3d-models-and-animation) · [8 Build order](#8-build-order) · [9 Decisions](#9-decisions-for-you)

Each part was looked at from six jobs: combat designer, enemy AI designer, boss designer, 3D artist, animator and performance engineer. Where they disagreed, the choice and the reason are written down.

## 1. What is wrong today

Measured in the running game: all 213 waves of the 50 stages, all 11 ships, 40 seconds of each sampled stage.

| Finding | Measurement | Effect on the player |
|---|---|---|
| Large V formations do not fit the screen | 22 of 33 V waves put ships partly off screen | Enemies you cannot hit or see |
| Ships sit on top of each other | More than a quarter covered in 17 of 36 circle, 6 of 34 grid and 4 of 33 line waves; the heavy is part of it in 15 of these 27 | Looks broken, hides who is about to shoot |
| Attacks are not coordinated | The game picks one random waiting ship at a time | Formations look different but play the same |
| Nothing new after stage 27 | The sniper is the last new enemy; 23 stages follow | The second half feels repeated |
| Pressure falls at the end | Average enemy shots on screen: stage 34 has 13, stage 44 has 7 | The last sector is not the hardest |
| Bosses share attacks | 39 of 76 attack slots are the same five: fan, ring, rain, spiral, drones | Bosses blur together after the first signature move |
| Every boss moves the same way | One sine sway for all ten | No personality in motion |
| Some guns miss single targets | Bolts that reach one distant ship, in damage per second: Hammer 2.8, Titan 7.6, Ember 7.6; Pioneer, the first ship, has 10 | A new ship can feel worse than the old one |
| Every enemy shot looks the same | One pink ball for all ten attacks | Speed and path cannot be read from the shot |
| Models only lean | 5 banking frames per ship, 1 still picture per boss | Guns, eyes, jaws, wings and rings never move |

The code and the measurements agree that frame time is healthy on this PC (about 7 ms), so there is room for more. A real phone has not been measured.

## 2. Rules for everything below

1. **Warn, fire, rest.** Every attack has a warning of at least 0.45 s (beams 0.75 s), then the shots, then a pause.
2. **The shape tells the path.** See the four shot shapes in 3.5. Pink and red stay reserved for things that hurt.
3. **There is always a way out.** Every pattern leaves a gap of at least 44 units at the player's height. The ship's hit box is 14 wide and a shot's is 6, so that is about twice what is needed.
4. **No cheap hits.** An enemy never fires when the player is closer than 70 units to its gun. Bosses are the exception: otherwise their gun would be a safe place.
5. **Teach, test, mix.** A new enemy or pattern appears alone first, then in numbers, then with others.
6. **Learnable stages.** Waves stay seeded, so a stage is the same on each try. Attack timing may vary a little.
7. **Movement has a reason.** An animation shows a state (waiting, charging, firing, hurt, freed). Decoration comes last.
8. **Accessible.** At most three flashes a second. With reduced effects on, warnings keep their shape and sound and lose only flash and shake.

**Shot budget** (enemy shots on screen at once). `SHOT_LIMIT` in `www/game.js`. An enemy that would pass the cap waits; a boss leaves out that beat. A mine counts as the 8 shots it becomes.

| Sector | Stages | Normal waves | Boss |
|---|---|---|---|
| 1 Outer Rim | 1–10 | 10 | 30 |
| 2 Asteroid Belt | 11–20 | 16 | 34 |
| 3 Nebula Core | 21–30 | 24 | 40 |
| 4 Dark Matter | 31–40 | 32 | 46 |
| 5 Singularity | 41–50 | 38 | 54 |

Before step 3 the peaks were 4 to 35 in normal waves and 13 to 52 at bosses. The Dragon (stage 10) reached 41, so its fire breath now fires every 0.11 s instead of 0.075 s.

## 3. Enemies

### 3.1 Formations

**Built** in `www/game.js` (`FORMATIONS`, `Squad`, `chooseFormation`), and the attacks in the last column are `SQUAD_ATTACKS`. Seven formations replaced the five old ones. A script played all 174 formation waves on the smallest screen (320 × 480) with the real, moving ships: none leaves the screen, and no two cover each other by more than a tenth. The tallest regular enemy is 52 high and the widest 50, so rows need about 48 and columns 54.

`x` is measured from the middle of the screen. On taller screens the whole formation moves down by up to 32, away from the hearts and the pause button. A heavy gets its own place and pushes the listed ships out.

| Formation | Ships | Places (x, y) | With a heavy | How it moves | How it attacks |
|---|---|---|---|---|---|
| **Arrow** | 10 | leader (0,160); arms (±40,128) (±80,96) (±120,64); inner (0,96) (±40,64) | 7 + heavy at (0,85) | The whole arrow slides left and right | **Volley:** fires from the tip outwards, 0.14 s apart, with one silent lane |
| **Wall** | 12 | rows of 5, 4, 3; 54 apart; y 62, 110, 158 | 9 in two rows at y 118, 166; heavy at (0,60) | Rows slide in opposite directions | **Brick rain:** one row at a time (1 row, 2 from stage 11, 3 from stage 31), always with one ship silent: that is the gap |
| **Wings** | 12 | x ±64 and ±114; y 64, 113, 162 | 12 + heavy at (0,90) | Wings open and close | **Pincer:** left wing, then right wing, aimed inwards |
| **Ring** | 8 | equal steps along a 104 × 56 oval around (0,118) | 8 + heavy at (0,118) | Turns slowly as one body | **Clock:** shots go around the ring |
| **Stairs** | 10 | five steps from (−112,58) by (56,18); second row 50 lower | none | Steps rise and fall like a wave | **Sweep:** from one side to the other; the player walks behind it |
| **Gate** | 11 | columns x ±118 at y 48, 96, 144, 192; top (0,48) (±58,48) | 10 + heavy at (0,60) | Columns drift 10 in, then 10 out | **Crossfire:** the columns shoot diagonally; the middle opens and closes |
| **Carousel** | 8 | equal steps along a 110 × 50 oval around (0,112) | none | Ships travel around the oval all the time | **Bottom fires:** only the ship at the lowest point shoots, a small fan each time |

Arrow, Wall and Wings are there from stage 1. The others arrive one at a time, always in the second wave of their first stage: Stairs 3, Ring 6, Gate 11, Carousel 16. Campaign stages do not repeat a formation.

The ship count is capped at the places. The rest wait outside and fill the empty places when half of the squad is gone.

**Shared movement.** All ships of a squad share one clock, so they move as one body. Each ship adds a drift of its own of at most 2 units. Ships of the same row are of the same type, and an elite takes the place in front.

### 3.2 Entrances and exits

Today there are three entrances. Six are planned, and each sector introduces some.

| Entrance | What it looks like | From stage |
|---|---|---|
| Drop | Straight in from the top, row by row | 1 |
| Side sweep | Two lines cross low and curl up into place | 2 |
| Funnel | One stream from the top middle splits left and right | 3 |
| Loop | A chain flies a full loop, then peels off into place. It can be shot for a combo | 12 |
| Warp | A thin ring opens for 0.4 s, then the ship stretches out of it | 21 |
| Behind | Ships pass upwards along the edges behind the player, marked by arrows first | 33 |

Nobody shoots before the formation stands, except in stream waves. When a group falls to its last two ships, they stop holding and dive one after the other, so a wave never ends in waiting.

### 3.3 Roles

Attackers alone make a flat fight. Each ship gets a role, and a wave mixes at most three.

| Role | Job | Who |
|---|---|---|
| Grunt | Fills the formation, simple shots | Dart, Delta, Saucer |
| Diver | Leaves the formation and makes the player move | Wasp, Hornet |
| Gunner | Aimed pressure, first target for good players | Interceptor, Sniper |
| Zoner | Takes away part of the screen | Spinner, Spider |
| Anchor | Large, slow, protects or supports the others | Heavy, **Warden**, **Carrier** |

### 3.4 Who shoots when: the attack director

**Built** as `Level.direct`. It plays one **attack card** at a time and rests in between:

- **Formation card** (half of the cards, a third before stage 4): the attack named in 3.1, if at least four ships hold their place. All ships fire the same plain ball, so the pattern can be read.
- **Pair card** (from stage 4): two divers from opposite sides, 0.5 s apart.
- **Cover card:** a zoner closes one part of the screen, then a gunner aims 0.5 s later.
- **Solo card:** single ships with their own attacks. Everything in the first wave of stage 1, and the filler when another card does not fit.

If the player was hit in the last 2 s, the next rest is twice as long.

| Sector | Tokens | Rest after a card | Ships in a solo card | Shot speed | Ships in a wave | Average shots in the air (measured) |
|---|---|---|---|---|---|---|
| 1 | 2–3 | 1.5 s | 1 | 120–135 | 5–9 | 3 |
| 2 | 3–4 | 1.2 s | 1 | 135–152 | 6–11 | 7 |
| 3 | 4–5 | 0.85 s | 2 | 152–169 | 7–12 | 9 |
| 4 | 5–7 | 0.5 s | 3 | 169–186 | 8–12 | 11 |
| 5 | 7 | 0.2 s | 4 | 186–200 | 9–12 | 12 |

The rests are shorter than first planned: with 2.2 to 1.0 s the late sectors would have been too easy.

**Checked.** 276 group attacks: a ship with 44 units of free space around it could always get through. The limit was never passed in 30 stages. The simulated beginner needs about 61 tries for the campaign (58 to 64 in six runs), and no stage needs more than 2.5 on average; stage 44 needed 3.8 before.

### 3.5 Shot shapes

**Built** (`Effects.drawOrb`). One pink ball became four shapes. All keep a white core, a pink edge and the same hit size.

| Shape | Meaning | Used by |
|---|---|---|
| **Ball** | Straight and even | Plain shots, fans, walls |
| **Needle**, points where it flies | Fast or aimed at you | Interceptor, Sniper, aimed boss shots |
| **Ring**, hollow | Slow, part of a circle | Spinner, bursting mines, boss rings and spirals |
| **Drop**, with a tail | Fire; later also things that fall or curve | Dragon and Inferno fire breath; lava and sickles in steps 6 and 7 |

### 3.6 Enemy by enemy

| Enemy (from stage) | Shooting today | Shooting planned | Animation planned |
|---|---|---|---|
| **Dart** (1) | One shot down | Same; in a volley, two quick shots from stage 15 | Wing guns slide forward, kick back when they fire |
| **Wasp** (2) | Dives at the player | Dive, plus a sting: three drops fall behind it from stage 14 | Wings beat; abdomen curls before the dive |
| **Delta** (3) | Two shots side by side | Two shots that spread apart slowly, so the safe place is between them | Gun pods open like shutters |
| **Saucer** (4) | One aimed shot | Aimed shot, then one more that leads the player's movement from stage 18 | Rim lights run around; the light nearest the player lights up as the warning |
| **Hornet** (6) | Dives like the Wasp | Crosses the screen in a flat S and shoots sideways in the middle | Afterburner stretches; sharp roll at each turn |
| **Heavy** (9) | Fan of five | Fan of five, then a slow fan of four through the gaps of the first | Cannons recoil one after the other; plates fall off at half health; smoke below a quarter |
| **Interceptor** (11) | Three in a line | Same line, fired as needles; from stage 24 it slides sideways between bursts | Wings sweep back while it charges |
| **Spinner** (16) | Ring of nine | Two rings of seven, the second turned by half a step | Spins up before firing, slows down after it. The spin speed is the warning |
| **Spider** (22) | Drops a mine | Two mines joined by a thread; shooting one drops the thread | Legs fold, abdomen glows, legs kick out on release |
| **Sniper** (27) | Beam straight down | Same beam; from stage 38 two snipers form a corridor that is always at least 70 wide | Barrel extends, turret plates open, lens turns from red to white |
| **Warden** (31, built) | – | Does not shoot. A curved shield covers ships behind it. Its back is open, so seekers, side shots and Overdrive are good against it | Shield petals open and close (closed 4 s, open 1.8 s); cracks show damage. The shield can be broken, and stays open when nobody is left to protect |
| **Carrier** (36, built) | – | Releases three small Hornets every 6 s from its side doors. Destroying a door stops that side | Doors slide, lights blink in order, drones drop out |
| **Echo** (41, built) | – | Holds the player's sideways position and fires the player's own pattern back, slowly. Story: a captured pilot who remembers how to fly | Copies the player's lean with a delay of 0.4 s; its colour flickers to that of the player's ship. It fires every 3.2 s and stands still while it fires, so one step aside is enough. Once freed, it flies beside the player for 8 s |

These three newcomers land at 31, 36 and 41, so with the bosses there is something new at least every five stages until 45. Stages 46 to 49 are exams: each brings back one sector's idea with all enemies.

**Built in step 5** (the ten existing enemies). What the player sees before each attack:

| Enemy | Warning shape | Where the pink light grows |
|---|---|---|
| Dart | Wing guns slide forward, wing panels light up | Nose |
| Wasp | Jaws open, wings fold back, it draws back | Engine: it will fly |
| Delta | Gun pods open like shutters | Both guns |
| Saucer | Rim lights fill up from the back to the eye | Eye |
| Hornet | Wings swing back, engines turn white, it draws back | Engine: it will fly |
| Heavy | Shoulder plates open, cannons pull back | Both cannons |
| Interceptor | Blades swing from the front to the back | Nose |
| Spinner | Spins six times faster, bolts light up | Middle |
| Spider | Legs fold in, green belly swells and turns red | Belly |
| Sniper | Barrel extends, turret opens, lens turns white | Muzzle |

- A second attack (`ATTACKS.x.then`) always charges again first, so it has its own warning: Heavy from 9, Spinner from 16, Saucer from 18, Interceptor from 24.
- The Interceptor steps aside only when there is room next to it; otherwise it fires its second burst from its place.
- The Hornet flies to the side, crosses at mid height and shoots down to both sides. Straight below it is safe.
- The two mines of the Spider burst into 6 shots each (was one mine with 8). The thread hurts.
- The sniper pair needs beams at least 98 apart, so that 70 stay free.
- Changed from the plan: the Saucer lights up towards its eye, not towards the player. The wasp's wings fold but do not beat.

### 3.7 States every enemy shows

| State | Motion | Time |
|---|---|---|
| Arrive | Engine long, small settle at the end | 1.1–1.6 s |
| Wait | Shared formation motion, eye looks towards the player | – |
| Warn | Its own charge animation, a growing pink light at the gun, a sound | 0.45 s |
| Fire | Kick back by 3 units, muzzle flash | 0.12 s |
| Hurt | White flash (exists), knocked 2 units up | 0.1 s |
| Destroyed | Up to stage 25: explosion and 3 to 5 broken pieces of the model that spin away | 0.6 s |
| Freed | From stage 26: the red eye goes out, turns green, the ship rights itself and flies off upwards | 1.2 s |

The freed ship replaces most of the explosion in the second half. It makes the story's twist visible in every kill, using ships that already exist.

### 3.8 How a stage is built

The five-stage rhythm stays: **learn, dive, storm, elite, boss**. Each wave has a job.

| Wave job | Length | Contents |
|---|---|---|
| Opener | 12 s | One known formation, half tempo |
| Lesson | 15 s | The new thing, alone |
| Flow | 15 s | Stream or asteroids: movement and combo, few shots |
| Mix | 20 s | The new thing with two known roles |
| Peak | 25 s | Largest formation, heavy or elite, two cards |
| Breath | 3 s | Coins, a power-up, sometimes a log signal |

Three examples:

| Stage | Waves |
|---|---|
| **1** (learn) | Drop + Wall of 5 Darts, solo shots → Arrow of 6, first volley → two Walls of 4 with a clear gap |
| **14** (elite) | Wings of Interceptors → stream → Stairs of Deltas and Saucers, sweep → elite Interceptor in a Ring → Gate with a Heavy |
| **34** (elite) | Carousel of Spinners → Warden in front of a Wall → asteroids with Hornet pairs → Behind entrance + Sniper → Arrow led by a Heavy, Warden on one side |

### 3.9 Endless mode

It uses the same cards. Every third wave adds one twist until the next boss: mirror (a second formation from the side), haste (shots 15% faster, 25% more coins), or fog (darker sky; warnings keep their full light). The player sees the twist's name before it starts.

**Where the newcomers fly (step 9, `guestAt` in `game.js`):** each is met behind or in front of a Wall in its first stage, and the Warden and the Echo come back once there. After that one joins every second wave, and the Carrier takes the last wave of even stages. Stages 46 to 49 bring back the Warden, the Carrier and, except in stage 48, the Echo. The first Warden has a weaker shield, and stage 44 has only one newcomer before its last wave, because it is full of elites. Six simulated beginners needed 56 to 66 tries for all 50 stages (60 to 75 before), and no stage needed more than 2.5 tries on average (3.8 before, in stage 44).

## 4. Allies

**Built in step 9** (`Ally` and `ALLY_FORMS` in `game.js`). Before, both wingmen hung beside the ship and shot straight ahead. Their damage per second is the same as then, plus 25% in Focus. There is no spare thumb for commands, so allies change formation by themselves and always for a reason the player can see.

| Formation | When | Places beside the ship | What they do |
|---|---|---|---|
| **Wings** | Normal flight | ±34, slightly behind | Shoot straight ahead |
| **Focus** | A boss, heavy or elite is on screen | ±27, level with the nose (at ±22 they covered the wings) | Aim at it, damage +25% |
| **Guard** | One life left | ±30, ahead of the ship | Each stops one shot, then needs 6 s to recover |
| **Parade** | Stage cleared | ±15, close behind (further back they were off the screen) | Roll once and speed off with the player |

Changing takes 0.4 s with an eased curve, a bank and a short engine flare.

**Characters**

| Ally | From | Its own thing | Animation |
|---|---|---|---|
| **Falcon** | Stage 5 | Fires a pair of bolts together with every fifth shot of the player | Banks a moment later than the player; wing flash when it fires |
| **Button** | Stage 26 | Collects coins in a small radius and blinks twice 0.6 s before something comes from behind or the side | Bobs, looks at the nearest danger, spins when the combo reaches a new step |
| **Freed ships** | Stage 26 | Every 20th freed enemy joins for 8 s and shoots green bolts. Two at most | Turns around, eye blinks green, takes a place on the outside |

Allies never block the view: they are drawn at 70% brightness when an enemy shot is within 40 units, and enemy shots are always on top.

## 5. Player ships

### 5.1 Balance first

**Built.** "Today" is before the change.

Damage per second, first ship's bolt = 1. "One target" counts only what reaches a single enemy far away.

| Ship | One target today | All bolts today | Change | One target after | All after |
|---|---|---|---|---|---|
| Pioneer | 10.0 | 10.0 | – | 10.0 | 10.0 |
| Falcon | 11.5 | 11.5 | – | 11.5 | 11.5 |
| Viper | 11.8 | 11.8 | – | 11.8 | 11.8 |
| **Hammer** | 2.8 | 12.0 | Middle bolt 0.75 → 1.5 | 5.6 | 14.8 |
| Oracle | 11.4 | 11.4 | – | 11.4 | 11.4 |
| **Ember** | 7.6 | 14.3 | Inner bolts 0.8 → 1.0, outer 0.7 → 0.5 | 9.5 | 14.3 |
| Glacier | 10.7 | 10.7 | Goes through all targets, keep | 10.7 | 10.7 |
| Phantom | 14.5 | 14.5 | Waves miss part of the time, keep | 14.5 | 14.5 |
| Longbow | 15.8 | 15.8 | – | 15.8 | 15.8 |
| **Titan** | 7.6 | 16.4 | Core 1.9 → 2.6 | 10.4 | 19.2 |
| Empress | 17.7 | 17.7 | – | 17.7 | 17.7 |

The Hammer stays the weakest at range on purpose: its reward is getting close. Its strong middle bolt is drawn larger.

The Ember got no extra damage in total. At bosses all four lanes hit, so it was never weak there, and more damage would have made the Glacier after it feel like a step back.

Average time to beat the bosses of stages 10, 20 and 30 with equal upgrades (simulated average player, 24 fights each):

| Ship | Before | After | After, compared with the ship before it |
|---|---|---|---|
| Hammer | 31.8 s | 26.4 s | 10% slower (was 32%) |
| Titan | 23.2 s | 19.0 s | 8% slower (was 32%) |
| Glacier | 25.1 s | 25.3 s | 19% slower, the largest step back that is left |

Measured again after step 8 with 48 fights each: Hammer 26.2 s, Titan 18.6 s, Glacier 23.9 s. The Glacier was 28% slower than the Ember in that test, so its lance went from 3.2 to 3.4 damage; now it is 22%.

### 5.2 Every ship shoots in its own way (built)

Before, all bolts were the same light in another colour. Now each ship has its own shot picture, rhythm and body movement. The *how to play* column is what the pattern should teach.

| Ship | Pattern | Shot look | Ship animation when firing | How to play |
|---|---|---|---|---|
| Pioneer | Twin bolts, left and right in turn | Short blue bolt | The gun that fires slides back | Learn to aim |
| Falcon | Trident, middle first | Three blue feathers | Wing tips light up | Sit in front of rows |
| Viper | Needle stream | Thin mint needles | Barrels glow brighter the longer it fires | Stay on target |
| Hammer | Fan of five | Orange slugs that shrink with distance | Whole ship kicks back 2 units | Go close |
| Oracle | One bolt, two seekers | Violet darts with a curved trail | The gold eye opens and looks at the target | Watch the shots, not the aim |
| Ember | Four lanes | Wide amber blades | Guns fire from the inside out | Cover the width |
| Glacier | Piercing lance | Long ice spear, frost where it passes | Rings along the barrel light up one by one as it loads | Line enemies up |
| Phantom | Crossing waves | White ribbons that weave | Outline shimmers on each crossing | Use the crossing points |
| Longbow | Rail stream | Blue tracer, every sixth one white and 50% stronger | Rails spark, small forward shake | Hold for the white shot |
| Titan | Piercing core and fan | Mint plasma ball, bronze bolts | The heart beats with each core shot | Be in the middle of it |
| Empress | Seekers and heavy bolts | Violet crowns and gold bolts | The twin blades open and close | Everything at once |

**As built:** `SHIPS` in `game.js` holds the shots with their delay and look, the kick (`recoil`) and what moves (`show`). `Effects.drawShot` draws the pictures. The damage per second did not change: the Pioneer fires one gun every 0.1 s instead of two every 0.2 s, and the middle bolt of the Longbow went from 0.6 to 0.55 to pay for its white shot. The kick moves only the picture, never the point that can be hit.

**Firepower levels (built).** Each power-up adds a pair of small bolts at the wing tips, and the ship shows it: level 1 opens small gun pods, level 2 adds a glow to the wings, level 3 adds a second engine flame. The player sees what is lost after a hit.

### 5.3 Overdrive (built)

Four versions with the same total damage and time, so none is simply better:

| Version | Ships | Effect |
|---|---|---|
| **Beam** | Pioneer, Viper, Glacier, Longbow | One beam, as today |
| **Trident** | Falcon, Ember, Phantom | Three narrow beams that open and close |
| **Storm** | Hammer, Titan | Short wide cone that wipes shots away |
| **Swarm** | Oracle, Empress | Eight seekers at a time that never miss |

Start: 0.25 s of slow motion (exists), the ship's parts open, the colour drains from the background. End: parts close, a puff of heat, 0.6 s of safety (exists).

Damage of one Overdrive per second, in bolts of the first ship (simulated average player, 120 uses in each of 10 stages; only damage that took health away counts):

| Version | Bosses (5, 15, 25, 35, 45) | Waves (9, 19, 29, 39, 49) |
|---|---|---|
| Beam | 34.3 | 27.1 |
| Trident | 34.8 | 25.2 |
| Storm | 34.8 | 27.0 |
| Swarm | 34.7 | 24.9 |

The averages are at most 9% apart. Single stages differ more: against the first boss, Storm and Swarm also hit its helpers and do about a quarter to a third less to the boss itself. Three rules keep the balance: ships inside the Storm share its power, five of the eight seekers go for a boss, and seekers do 15% more against waves because some arrive too late. The numbers are in `OVERDRIVES` in `game.js`.

### 5.4 Flight animation (built)

| Moment | Motion |
|---|---|
| Moving sideways | 9 banking frames instead of 5, so the roll no longer jumps |
| Moving up or down | Engine flame grows or shrinks by 40% |
| Starting a stage | Flies in from below with a full roll, 0.8 s, cannot be hit. Without the roll when effects are reduced. After a revive it is in place at once, so that the countdown shows where it is |
| Near miss | A light runs along the wing on the side of the shot |
| Hit | Tilts away from the shot, two sparks trail from the damaged side until the next stage |
| Stage cleared | Speeds off upwards with the allies |

## 6. Bosses

### 6.1 The shape of a fight

1. **Reveal** (exists): name, power and line, first meeting only.
2. **Arrival:** 2 s, parts unfold. This shows which parts will attack.
3. **Phase 1:** the signature move alone, then with one simple shot.
4. **Phase change:** 1.5 s without shots. Armour breaks off or a part opens. The look stays changed.
5. **Middle phases:** the second move, then both together.
6. **Last phase:** the signature in its hardest form, new music layer.
7. **End:** 1 s of slow motion, the red light goes out, the last words. From stage 30 the boss is freed and leaves instead of exploding.

After each large attack the boss is open for 1.2 s and takes 30% more damage at a glowing weak point. That gives brave players a reason to come close. Health goes up 8% to keep fights at 20 to 50 seconds.

**Shared attacks go from 39 of 76 slots to 16 or fewer.** Every boss gets a second move of its own.

### 6.2 Boss by boss

| Boss | Movement | Signature (exists) and its hardest form | Second move (new) | Parts that move |
|---|---|---|---|---|
| **5 Overlord** 2 phases | Heavy, stops at three places | *Shield Matrix.* Last phase: orbs move in and out | **Closing gate:** two walls of balls slide in from the sides and stop, leaving a lane 70 wide | Side cannons recoil; armour plates open to show the eye |
| **10 Dragon** 2 | Swings like a snake, head first | *Fire Breath.* Last phase: two sweeps with a pause between | **Wing beat:** each beat pushes one curved row outwards | Wings beat, jaw opens, tail follows late |
| **15 Death Lord** 3 | Disappears, returns at another place marked by a shadow | *Sickles.* Last phase: four, in pairs | **Harvest:** rows cut across from left and right in turn, each with one gap | Blades swing, jaw opens, eyes light up |
| **20 Dark Star** 3 | Hardly moves; the cage turns | *Gravity Well.* Last phase: the well wanders | **Collapse:** a ring flies out, stops for 0.6 s, then falls back in | Two cage rings turn against each other; lava glows with damage |
| **25 The Void** 3 | Jumps through its own portal | *Portals.* Last phase: portals on three sides | **Exchange:** shots enter one portal and leave another; the exit shines first | Outer ring turns, spikes open like an iris |
| **30 Poseidon** 4 | Long glides from edge to edge | *Tidal Wave.* Last phase: two gaps, one closes | **Undertow:** three streams that weave like water | Fins ripple, trident glows from the tip |
| **35 Arachnis** 4 | Climbs: short quick steps, then still | *Webs.* Last phase: webs joined by threads | **Leg strike:** up to three legs mark a lane and stab down it | Eight legs move in two groups; the abdomen pulses before webs |
| **40 Inferno** 4 | Shakes, sinks a little lower in each phase | *Meteor Storm.* Last phase: meteors leave slow embers | **Eruption:** lava drops fly up and fall in arcs, landing places marked | Jaw opens, back spikes rise, cracks glow |
| **45 Comet King** 4 | Fast dashes with a long rest | *Cosmic Ray.* Last phase: rays follow a clear rhythm of four | **Crown shards:** nine crown points fire one after the other, clockwise | Crown turns, points leave and return, ice cracks |
| **50 Hive Mind** 4 | Phase 1 still, then drifts towards the player's side | *Singularity Spiral.* Last phase: the arms change direction once, after a warning | **Remember:** repeats one signature of an earlier boss in each phase, with that boss's name on screen | Tentacles wave, eye follows the player, captured ships turn green one by one as health falls |

**Hive Mind finale.** At a tenth of its health all shots vanish and the music stops. The eye looks at the player and the red light flickers. The player's next shots do not hurt it; each one turns more ships green. When the last one is green, the eye closes. Then the existing ending plays. Nothing can go wrong here: it is the reward for the fight.

**Built for bosses 5 to 25** (`www/bosses.js`):

- Each boss has `fly` or `jumps` (movement), `own` (its two own moves), `weak` (the glowing point) and `tough` (health against its stage).
- After an own move the weak point glows gold for 1.2 s. Shots that land within 24 of it do 30% more damage.
- Death Lord and The Void jump after every second attack and at each phase change. They do so instead of opening the weak point that time. They cannot hurt or be hurt while they are away, and a violet shadow marks the new place 0.6 s before they arrive.
- The closing gate marks its lane at once, waits 0.8 s, needs 1.7 s to close, and the mark stays until the walls leave.
- Health is set per boss instead of 8% for all: Overlord 1, Dragon 1.2, Death Lord 1.35, Dark Star 1.08, The Void 1.
- The first two bosses shoot 12% slower and rest 0.35 s longer, because their new moves made them too hard for beginners.

| Boss | Fight before (s) | Fight now (s) | Simulated beginner wins the first try, before | Now |
|---|---|---|---|---|
| Overlord | 21 | 21 | 64% | 85% |
| Dragon | 15 | 18 | 77 to 84% | 69% |
| Death Lord | 20 | 24 | 100% | 94% |
| Dark Star | 27 | 26 | 92% | 95% |
| The Void | 26 | 23 | 93% | 81% |

Times are medians without the arrival and the phase changes (1.5 s each). The Dragon stays a little below 20 s on purpose: with 8% more health, the simulated beginner won only 51%.

**Built for bosses 30 to 50** (`www/bosses.js`):

- The leg strike marks each lane for 1 s or more. Lava lands 1.7 s after it leaves, in a circle that closes in. Threads between webs are white while they are spun and hurt after 1 s.
- The Hive Mind remembers fire breath, sickles or gravity well in phase 2 (with the second move of the same boss), and portals, tidal wave or cosmic ray in phase 3.
- During its spirals the eye fires one aimed needle about once a second. Without it, the last boss was the easiest of the five.
- `hard` names the move that has its own last-phase form in the attack list (`cosmicRayHard`, `spiralHard`).
- From Poseidon on a beaten boss is freed: its lights turn green and it flies away. Nothing explodes.
- The finale starts at a tenth of the health (`startFinale`, `wake`). While it runs, `PlayerShip.hit` does nothing. Without any shots the ships wake up by themselves, so it always ends: about 5 s with shots, 9 s without. No shot can skip a phase or the finale. In endless flights it plays too, then the music returns.
- Health: Poseidon 1, Arachnis 1, Inferno 1.1, Comet King 0.95, Hive Mind 1.45.

| Boss | Fight before (s) | Fight now (s) | Simulated beginner wins the first try, before | Now | Hits per fight, before | Now |
|---|---|---|---|---|---|---|
| Poseidon | 23 | 23 | 98% | 90% | 2.8 | 2.7 |
| Arachnis | 27 | 28 | 98% | 90% | 1.3 | 2.9 |
| Inferno | 25 | 25 | 98% | 95% | 1.9 | 2.5 |
| Comet King | 35 | 33 | 77% | 92% | 4.4 | 3.2 |
| Hive Mind | 24 | 34, with the finale | 100% | 100% | 0.9 | 2.2 |

The simulated beginner arrives with all the upgrades it could buy on the way. A search found a safe way through every attack on short and tall screens.

### 6.3 Order of phases

`S` signature, `N` new move, `x` one shared simple attack.

| Phases | Bosses | Lists |
|---|---|---|
| 2 | Overlord, Dragon | S x · N S+ |
| 3 | Death Lord, Dark Star, The Void | S x · N S · S+ N |
| 4 | Poseidon, Arachnis, Inferno, Comet King | S x · N x · S N · S+ N |
| 4 | Hive Mind | S drones · Remember + N of that boss · Remember + S · S+ |

That is 14 shared slots in total, or 16 if the Hive Mind keeps drones in two more phases.

## 7. 3D models and animation

### 7.1 Method

The game keeps its Canvas engine. All movement comes from pictures rendered with the tools in `art/`: Sculta builds the models and `tracer.mjs` lights them. There are three ways to animate, from cheap to expensive:

1. **Code motion:** move, turn, stretch the finished picture. For recoil, bobbing, knock-back.
2. **Layers:** render a part as its own picture and move it over the body. For rings, wings, legs, blades, doors.
3. **Frame loops:** render the model in several poses. For anything whose light must change with the pose.

Rule: use the first one that looks right. A part that turns in the picture plane is a layer. A part that turns towards or away from the camera needs frames.

**Poses and layers (built).**

- A model takes a pose: `craft((m, s, { charge = 0 }) => …)`, with values from 0 to 1. The default is the resting ship.
- `VIEWS` in `art/render-fleet.mjs` lists the extra pictures of a sheet. They follow the five banking frames and use the same frame size, so nothing jumps.
- `m.part('ring')` starts a layer. `shootLayer` renders it alone, as squares around the middle of the model. Use `flat` for a layer that turns in the game: its light comes from straight above, so it fits at every angle.
- In the game, a boss with layers has `layers` and `paint(ctx, boss)` in `BOSSES`. `boss.open` reaches 1 before it shoots.

| First two | Pictures | What you see |
|---|---|---|
| Heavy | 10 whole, 10 damaged | Shoulder plates slide open over glowing cores and the cannons pull back; then one cannon kicks after the other. Armour flies off at half health; smoke below a quarter |
| The Void | Ring 4, door 4, body 2 | The ring turns, faster with damage. Before an attack the spikes swing out and the iris opens. The frame cracks in the last phase |

The Heavy's outer shots now leave from its cannons. Its second fan (3.6) belongs to step 5, the second move of The Void (6.2) to step 6.

### 7.2 List of models

| Group | Models | Today | Planned |
|---|---|---|---|
| Player ships (built) | 11 | 9 banking frames, 3 "Overdrive open" frames; Pioneer: 2 more for its guns. One small gun shared by all ships (`pod`); the wing glow and second flame are light. 24-view turntable at home | – |
| Enemies (built) | 10 | 5 banking, 3 warning, 1 firing (also the dive), 1 freed. Spinner: level, 3 warning, freed. Heavy: 21 | – |
| New enemies | 3 | – | Warden, Carrier, Echo with the full set (built). Petals and doors move in the ten pictures; the light of the shield, its cracks and the burnt doors are drawn by the game, so no layers were needed |
| Freed versions | 13 | The ten enemies: last picture of each sheet | The three new enemies |
| Bosses (built) | 10 | 3 or 4 layers, a damaged body (Dark Star: three heats), 3 poses for a jaw. 30 to 45: also a freed body. Hive Mind: arms, core, eye and a ring of captured ships, each red and green | – |
| Allies | 2 | 5 frames | Button: blink and spin; Falcon as a player ship |
| Wreck pieces (built) | 6 | Wing, nose, engine, plate, barrel, ring: one grey sheet, tinted by the game (`Effects.wreck`) | – |
| Hazards (built) | 8 | Mine 2 (dark, lit), sickle 8, shield orb 8, lava lump 8 (also the meteors), portal rim 2 (violet, red; it turns in the game), web anchor 1, stabbing leg 2 (a piece that repeats, and the tip). Beams, threads, webs and wells stay as light | – |
| Asteroids (built) | 3 | 24 frames of real tumbling each (12 looked jerky: 30 degrees a step). Small chips fly off when one breaks | – |
| Coins, power-ups (built) | 1 + 6 | Coin 8 frames, half a turn. Capsules 8 frames that sway 42 degrees to each side, so the sign can always be read | – |
| Treasure ship (built) | 1 | 5 banking frames, 1 with the hatch open. Five of its 16 coins spill out while it is hit | – |
| Explosions (built) | 2 | 16 pictures of 128 pixels each and one smoke puff, painted by `art/blast.py`. 0.5 s, turned at random; big ones leave smoke | – |

### 7.3 Timing

| Motion | Frames | Speed |
|---|---|---|
| Banking | 9 (player), 5 (enemy) | Follows real movement |
| Warning | 3 | 0.15 s each, last one holds until the shot |
| Firing | 1 plus code recoil | 0.12 s, eases back |
| Boss wing, jaw, leg | Layers or 4 poses | 0.3 to 0.8 s, slow in, fast out |
| Boss rings | Layer | 20 to 60 degrees a second, faster with damage |
| Coin, capsule, asteroid | 8 to 24 | 8 to 14 pictures a second |

Boss parts always move first and shoot second. The motion is the warning.

### 7.4 Memory and size

Before step 4: 17.5 MB for all finished sprites with their white-flash copies, because everything was prepared at the start. **Now (built, `Effects.prepare`): 16.5 MB at most** after playing all 50 stages in a row, 19.9 MB in endless flights (after step 10; the small objects take about 5 MB and always stay). Each stage prepares its own craft in the first moments, about 3 ms per frame. Above 12 MB, the pictures that were not used for the longest time are dropped.

| Rule | Reason |
|---|---|
| Prepare only the current stage's enemies and boss, plus the chosen ship, during the scene or the first 1.6 s of the stage | Ten bosses with 12 pictures each would need about 50 MB without flash copies |
| Flash copies only for level frames; other frames use the nearest one | Halves the cost of new frames |
| Limit: 25 MB of finished sprites at any time | Safe for phones with 3 GB of memory |
| Limit: 8 MB for all pictures in the app | All pictures are about 7.2 MB now. The unused old pictures (about 6 MB) are deleted |
| Layers of one boss: 5 at most, 6 draw calls | Keeps the busiest fight cheap |

**Frame time:** at most 12 ms for 99 of 100 frames on a mid-range phone, tested with stage 49 and the Hive Mind. On a PC slowed down four times, step 5 stays below 9 ms and is no slower than step 4. The boss fights of step 6 take 3 to 5 ms (2.7 to 4 ms before), the last phases of step 7 take 5 to 7.5 ms (4.7 to 6 ms before). Stages 31 to 49 with the enemies of step 9 take 2.3 to 3.0 ms (2.3 to 2.9 ms before). The ships of step 8 take 2.8 to 4.7 ms, shooting or in Overdrive (2.3 to 4.8 ms before). A real phone has not been tested. If it is higher, cut in this order: sparks, background layers, wreck pieces. Never cut warnings or shots.

## 8. Build order

Each step can be played and released on its own. Risky things come early, and pure decoration comes last.

| Step | Contents | Done when |
|---|---|---|
| **1. Formations** (built) | Seven formations, caps, heavy places, shared movement | A script finds 0 ships off screen and 0 overlaps above a tenth in all 50 stages |
| **2. Weapon balance** (built) | Hammer, Ember, Titan | The simulated beginner finishes all 50 stages in 60 to 80 tries (73 today), and no ship needs more than 25% longer for a boss than the ship before it |
| **3. Attack director and shot shapes** (built) | Cards, shot budget, four shapes, rules 3 and 4 | Average shots rise from sector to sector; the cap is never passed; a check finds a gap of 44 in every wall pattern |
| **4. Poses in the art tools** (built) | `pose`, part export, loading per stage | One enemy (Heavy) and one boss (The Void) are fully animated in the game; memory below 25 MB |
| **5. Enemies** (built) | Animation for all ten, freed ships, wreck pieces | You can name each enemy's attack from the warning alone, with the sound off |
| **6. Bosses 5 to 25** (built) | Second moves, movement, moving parts, weak points | Fights last 20 to 50 s; at most one shared attack in a phase |
| **7. Bosses 30 to 50** (built) | Same, and the Hive Mind finale | Same, and the finale cannot be lost or get stuck |
| **8. Player ships** (built) | Own shots, recoil, banking, four Overdrives | Overdrive damage within 10% of each other |
| **9. New enemies and allies** (built) | Warden, Carrier, Echo; ally formations; freed escorts | Something new by stage 45 at least every five stages |
| **10. Small models** (built) | Explosions, mines, sickles, asteroids, coins, capsules | No flat shapes left except beams and wells |

After each step: play at phone size with touch and keyboard, with and without reduced effects, and run the frame-time test. **A real phone must be tested after step 4**, because that step decides how much animation the rest may use.

**Where it goes in the code:** formations, director, enemies, allies and weapons in `www/game.js`; bosses in `www/bosses.js`; shapes, layers and loading in `www/effects.js`; models in `art/fleet.mjs`; poses in `art/kit.mjs` and `art/render-fleet.mjs`. If `game.js` becomes hard to work in, waves and formations move to a new `www/waves.js`. The save format does not change.

**Risks**

| Risk | Answer |
|---|---|
| The game gets harder by accident | The simulated beginner runs after every step; `toughness` is adjusted, not the patterns |
| Too much on screen to read | Shot budget, dimmed allies, warnings always on top |
| Phones run out of memory | Loading per stage before any new frames are added |
| Boss work grows without end | Two moves and five layers per boss are the limit |
| Layers look wrong because their light is fixed | Use frames for that part, as rule 7.1 says |

## 9. Decisions for you

The plan works with the recommended answer if you do not choose.

1. **Order.** Recommended: as in section 8, so fairness problems are fixed first. Other option: bosses first, because they show best in videos and on the store page.
2. **Freed ships instead of explosions from stage 26.** Recommended: yes, with a small burst so that a kill still feels strong. It fits the story but is softer than a full explosion.
3. **Three new enemies.** Recommended: yes. Without them the second half has new patterns but no new faces.
