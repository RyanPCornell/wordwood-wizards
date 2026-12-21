# Wordwood Wizards

A magical spelling adventure for iPad (and any web browser). Explore Wordwood Island, battle and befriend creatures called Wordlings, and cast spells by **spelling words** from the *2027 Words of the Champions* spelling bee list (One Bee, Two Bee and Three Bee, about 4,000 words).

Plain HTML/CSS/JavaScript, no build step and no accounts. It runs from GitHub Pages or any web server.

## How to play
1. **Create your wizard.** Pick a name, skin, hair and robe, then choose a first pet: Sproutle (Leaf), Bubbit (Water), Emberkit (Fire) or Zappuff (Storm).
2. **Explore.** Tap a land on the island map, then tap anywhere to walk. Your pet follows you. Bump into a wandering Wordling to start a battle, and walk over treasure chests for gold and potions.
3. **Battle.** Choose a spell element and a power level:

   | Spell | Words to spell | Power | Unlocks |
   |---|---|---|---|
   | Level 1 (Fire Spark, Splash, Leaf Toss, Zap) | 2 | ★ | start |
   | Level 2 (Fireball, Bubble Blast, Vine Whip, Thunder Bolt) | 3 | ★★ | start |
   | Level 3 (Flame Tornado, Tidal Wave, Petal Storm, Lightning Storm) | 4 | ★★★ | level 4 |
   | Level 4 (Phoenix Blaze, Mega Tsunami, Ancient Oak, Sky Dragon) | 5 | ★★★★ | level 8 |

   Each word is **shown for a few seconds** (you can turn this off or change the time in Settings), spoken out loud, then hidden so you spell it from memory. The more words you spell right, the stronger the spell. Peeking again with the eye button gives half power for that word.
   - **Elements:** Water beats Fire, Fire beats Leaf, Leaf beats Storm, Storm beats Water. Super-strong spells do double damage.
   - **Perfect spelling** (every word right) raises a shield that blocks half the next hit, and your pet does a double-power move.
   - Missed words show the correct spelling, are read out letter by letter, and come back more often later.
4. **Befriend Wordlings.** After beating a new creature, spell 3 words (get at least 2 right) to make it a pet. Choose your battle buddy in the Pet Den.
5. **Beat the bosses.** Win 4 battles in a land to open the boss gate. Defeat the boss to unlock the next land: Lollipop Meadow → Mushroom Hollow → Bubblewater Bay → Crystal Caverns → Thunder Peaks → Ember Volcano, then across the sea to the Starlight Isles: Coral Kingdom → Cloudtop Castle → Starlight Summit. There are 17 Wordlings to befriend and 9 bosses to beat.
6. **Wordwood Village** (the middle of the map) has a healing fountain, a shop (hats, robes, stronger wands, potions), the Wardrobe, the Pet Den, the Spellbook and Settings.

## Spellbook and settings
- The **Spellbook** shows words spelled, accuracy, your *tricky words* (tap to hear them), a practice round, and a CSV download of your progress.
- **Settings:** choose word lists (One/Two/Three Bee), keyboard or easier letter tiles, show-the-word-first and how long, words with capitals/spaces/hyphens, voice, speaking speed, music volume and sound effects.
- If this game is hosted on the same website as *Super Crazy Fun Spelling Fun Time*, it can use your Word Check ratings there so "Don't know" and "Maybe" words show up more often.

Progress saves automatically in the browser on that device.

## Put it on GitHub Pages
1. Publish this folder as a new GitHub repository (GitHub Desktop: **File → Add Local Repository**, then **Publish repository**, unchecking "Keep this code private").
2. On GitHub: **Settings → Pages → Deploy from a branch → `main` / root → Save**.
3. After a minute it's live at `https://YOUR-USERNAME.github.io/wordwood-wizards/`.

**On the iPad:** open the link in Safari and tap **Share → Add to Home Screen**. It launches full screen with its own icon and keeps working offline after the first visit. If you hear nothing, check that silent mode is off. Sound starts after your first tap (an iOS rule).

## Run it locally
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Project layout
```
index.html          page shell and HUD
css/style.css       all visuals and animations
js/words.js         the word list (word, bee level, part of speech, alternate spellings)
js/data.js          elements, spells, creatures, lands, shop items
js/art.js           all the hand-built SVG art (wizard, creatures, scenery, icons)
js/save.js          saved game, levels, smart word picking, answer checking
js/audio.js         sound effects, procedural music for each land, speech
js/ui.js            screens, panels, transitions, particles, HUD
js/spell.js         the spelling challenge
js/battle.js        turn-based battles, spell animations, befriending
js/world.js         the island map and the walk-around lands
js/screens.js       title, character creator, village, shop, wardrobe, pets, spellbook, settings
js/app.js           startup
sw.js               offline caching
```

## Credits
Word list: *2027 Words of the Champions*, Scripps National Spelling Bee. Parts of speech were tagged automatically, so a few may be a little off. The game design, characters, art and music are original to this project.
