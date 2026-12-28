# Hand tool jigs lesson

Seven shop-made woodworking aids, worked from Graham Blackburn, *Jigs & Fixtures for the Hand Tool Woodworker*. Open `index.html` in a browser. It is one file; only the web fonts load from the internet.

| Part | Book reference |
|---|---|
| V-block: when friction holds a board | Chapter 1, page 18 |
| Winding sticks: magnifying a twist | Chapter 2, page 43 |
| Compound miter box: slots for a sloping box | Chapter 3, page 79 |
| Miter shooting board: angle errors around a frame | Chapter 4, page 95 |
| Boring guide: repeated errors and shelf rock | Chapter 6, pages 124 and 125 |
| Diagonal strips: testing a frame for square | Chapter 2, page 42, and chapter 7, page 135 |
| Bevel support block: angle from bevel length | Chapter 8, pages 152 to 155 |

The book is a shop manual with few calculations. Most of the formulas and some starting values were added, and each part says which. Chapter 5, joinery, is not covered yet.

## Changing it

Edit the files in `src/`, not `index.html`, then rebuild. It needs Node.js and no packages.

    node src/test.mjs    # checks the math against the book and by a second method
    node build.mjs       # writes index.html

- `src/model.mjs`: the math
- `src/figs.mjs`: the drawings
- `src/strings.mjs`: all the text, so a new language goes here
- `src/ui.js`, `src/page.html`: controls and page

## Two things to know about the book's figures

- Figure 6B labels the V-block 25 degrees, but the V as drawn measures nearer 50. The lesson uses the label.
- Figure 69B gives 60 and 52 degrees for a compound miter box without saying what it is for. A four-sided hopper leaning 36.5 degrees comes closest, at 59.3 and 51.2.

## Credits

The drawings use the Anatomy kit, MIT License, copyright (c) 2026 Ryan. See `vendor/anatomy/LICENSE`. The book is not included here.
