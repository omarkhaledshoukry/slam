GRAMMAR SLAM 1.9 — SEPARATE ASSETS EDITION

PLAY
Extract the entire ZIP first. Open index.html in your browser.
Keep index.html and its assets folder together. The game uses local image
files and works offline. No installation or build step is needed to play.
The main menu reads FIGHT RHYTHM / 1.9.

WHAT IS SEPARATE
index.html contains the game code and interface, approximately 150 KB.
assets/ contains 58 full-resolution sprite sheets and four backgrounds.
The lossless WebP images are byte-for-byte identical to version 1.9's web
artwork. No resizing, thumbnail substitution or quality reduction is used.
The total download is still around 85 MB because the artwork is unchanged.
This edition includes editable source and settings. The original PNG masters
and face-reference images remain in the larger Full Project edition.

CONTROLS
LEFT / A / left half: punch and advance a correct highlighted word.
RIGHT / D / right half: punch and fix a wrong word; then LEFT advances it.
BOTH sides together or SPACE: defend against incoming attacks only.
A block never fixes or advances a word. Wrong-hand punches trigger counters.
Opponents also attack on their own probabilistic rhythms. Watch the cue.
Escape pauses. Three rounds per opponent; 23 opponents and 69 rounds.

EDIT THE SENTENCES
Edit sentences.txt, then import it through GET THE PROJECT in the game.
Each line uses {correct|wrong|explanation}; ~ separates wrong alternatives.
The supplied sentence pack is embedded as the offline fallback.

EDIT ATTACKS, CAMERA OR CODE
combat.json contains individual opponent attack intervals, probabilities,
windups and pattern weights, plus camera zoom and parallax strengths.
src/ contains the editable game code, CSS, interface and sprite metadata.
After editing source/settings, rebuild this separated edition with:
  python3 build.py --profile web
On Windows, use python in place of python3 if that is your Python command.
The builder only needs standard Python; it does not resize the images.

OPTIONAL LOCAL SERVER
Double-clicking index.html is sufficient to play. Browser security rules can
restrict the in-game project/HTML export buttons when opening local files.
For those downloads, or automatic sentence-file loading, serve this folder:
  python3 start-server.py
It opens a browser tab and prints its local address. Keep the terminal open.
Use Ctrl+C to stop. It listens only on your own computer.
For hosting, upload index.html and the complete assets folder together.

PHONE TILT
Enable Tilt in the menu on a supported phone browser. HTTPS or an approved
local secure context and motion permission may be needed. Reduced Motion
switches off the camera effects. No orientation data is sent anywhere.

VARIANTS
This ZIP keeps artwork in external files. The Play edition packs the same
art into a single large HTML file. The game rules and image quality match.
