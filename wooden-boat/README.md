# How wooden boats go together

An interactive lesson. Open `index.html` in a browser. It is one file; only the web fonts load from the internet.

- **Nine study boats**: sloop, Friendship sloop, catboat, ketch, powerboat, pinky schooner, lapstrake rowboat, sailing dory and flat-bottomed skiff. Each has an exploded view, a parts list with stock sizes and materials, a sheet for every part, dimensioned plans and a table of offsets.
- **Five calculations**: bending frames, laying out planks, deck beams, hollow masts and tillers.

**These are study plans, not building plans.** No naval architect has checked them for strength, stability or safety.

Sources are on the lesson's Credits page (`index.html#credits`).

## Changing it

Edit the files in `src/`, not `index.html`, then rebuild. It needs Node.js and no packages.

    node src/test.mjs    # checks the math
    node build.mjs       # writes index.html

- `src/hulls.mjs`: the shape and size of each boat. Plans, offsets, weights and part sizes are all measured from it.
- `src/model.mjs`: the math for the five calculations
- `src/figs.mjs`: the drawings
- `src/strings.mjs`: all the text, so a new language goes here
- `src/ui.js`, `src/page.html`: controls and page

The drawings use the Anatomy kit, MIT License. See `vendor/anatomy/LICENSE`.
