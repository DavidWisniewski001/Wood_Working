# Wooden boat lesson

Nine boats and five calculations from Bud McIntosh, *How to Build a Wooden Boat*. Open `index.html` in a browser. It is one file; only the web fonts load from the internet.

| Part | Book reference |
|---|---|
| Nine boats the book describes, and how each one differs | Foreword, chapters 3, 7, 8, 12, 18, 19, appendix C |
| Why a frame is split before it is bent | Chapter 7, pages 70 to 72 |
| Laying out planks with a diminish board | Chapter 9, pages 90 to 93 |
| Every deck beam from one mold | Chapter 13, page 140 |
| How hollow a mast can be | Chapter 18, pages 207 to 212 |
| Tiller length and the push on the bearing | Chapter 19, page 221 |

The lesson says where a formula or a value was added and is not from the book. The boat shapes are typical ones drawn for the lesson, not plans. It is for learning, not for sizing a real boat.

## Changing it

Edit the files in `src/`, not `index.html`, then rebuild. It needs Node.js and no packages.

    node src/test.mjs    # checks the math against the book's numbers
    node build.mjs       # writes index.html

- `src/model.mjs`: the math
- `src/figs.mjs`: the drawings
- `src/strings.mjs`: all the text, so a new language goes here
- `src/ui.js`, `src/page.html`: controls and page

## A wrong number in the book

The caption of Figure 18-10 gives 1 1/8 inch staves for a 6-inch round mast. The book's own rule, a wall of at least one fifth of the diameter at the corners of the hollow, needs about 1 3/4 inches. The lesson follows the rule and points out the difference.

## Credits

The drawings use the Anatomy kit, MIT License, copyright (c) 2026 Ryan. See `vendor/anatomy/LICENSE`. The book is not included here.
