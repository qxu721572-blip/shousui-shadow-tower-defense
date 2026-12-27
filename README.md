# Shou Sui: Shadow Tower Defense · 守岁 影子塔防

![Shou Sui](docs/thumbnail.jpg)

A 3D tower defense game for Chinese New Year's Eve where **the towers never attack**. You move a single lantern so the shadows of red paper-cuts fall across the stone paths and strike the Sui, the spirits that creep in to touch the foreheads of sleeping children.

Built with three.js. Runs in any modern desktop or mobile browser (WebGL2).

## How it plays
- Place paper-cuts: Bamboo, Tiger, Carp, Peach, Rooster, Firecracker, Horse Lamp and Door God. They never attack on their own.
- Move the lantern so their shadows cover the path. A low lantern casts long, faint shadows; a high lantern casts short, dark shadows that hit harder.
- Fling the lantern and let go: it keeps swinging, and its sweeping shadows slice through every Sui they cross. Long chains pay out coins.
- Overlap two kinds of shadow for 8 combos, each named after a line of classical Chinese poetry.
- Light low stone lanterns for extra-long shadows, and blow out your lantern for **Lights Out**, when the whole yard turns to shadow.
- Parasol Sui block shadows from above, ghost-lamp Sui fade your shadows, moths eat your flame, the Nightmare grabs your lantern and the Nian fears firecrackers.
- Two maps, five night Watches of 15 waves, 18 New Year gifts, 5 night events, 3 difficulties and an endless mode. A Page Boy can carry the lantern for you.

## Controls
Drag to move the lantern · mouse wheel or slider for height · `1`–`8` pick paper-cuts · `Space` Lights Out · `Enter` start the wave · `C` Page Boy · `F` lantern follows cursor · `X` speed · `P` pause

## Run locally
Browsers block scripts opened straight from disk, so serve the folder:
```
python -m http.server 8000
```
then open http://localhost:8000

## Screenshots
| | |
|---|---|
| ![](docs/02-placing-paper-cuts.jpg) | ![](docs/03-shadow-sweep.jpg) |
| ![](docs/05-lights-out.jpg) | ![](docs/06-lake-pavilion-nian.jpg) |

## Credits
Concept, direction and playtesting by the creator. All code, the 3D scene, the canvas-drawn paper-cut art, procedural models, and the Web Audio music and sound were written with Claude (Anthropic). No external images or audio files are used.

Fonts: LXGW WenKai, Ma Shan Zheng and Cinzel, under the SIL Open Font License. three.js is MIT licensed.

## License
Code: MIT (see LICENSE). three.js is MIT; the bundled fonts are under the SIL Open Font License 1.1.
