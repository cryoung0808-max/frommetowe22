FROM ME TO WE - V23 / Adding media

1. Place your product photographs or videos in this folder (assets/showcase/).
2. Open script.js and find `const projectMedia = {` near the end.
3. Fill in `src` for the relevant media key. Use a path relative to index.html.
   Example:
     'ballot-overview': {type:'image', src:'assets/showcase/ballot-overview.webp', alt:'Our final ballot design'},
     'ballot-folding':  {type:'video', src:'assets/showcase/ballot-folding.mp4', poster:'', alt:'Folding demonstration'},
4. You may change `type` to 'image' or 'video' and update `alt` and optional video `poster`.
   Images are fitted without cropping. Videos use native playback controls.
5. Empty paths display the current placeholders. Missing/broken files fall back to placeholders.
   Captions can be changed in index.html (search for data-project-media="KEY").

Available media keys:
  bus-stop, metro
  ballot-overview, ballot-edges, ballot-folding
  box-overview, box-transition, box-side-access
  booth-overview, booth-lighting, booth-detail
  reflection, contribution, connection

The Information chapter currently uses an HTML/CSS device illustration.
The Time chapter uses the same fictional scenarios as the existing station finder.
The Participation chapter links to the live local ball pool already in the prototype.
All figures are simulated, not official election data.

V24 supplied media:
  bus-stop.webp, metro.webp, ballot-overview.webp, booth-overview.png
  ../guide/verify-identity.webp and ../guide/receive-ballot.webp are linked directly in index.html.
  The supplied file named "whats new_booth.gif" contained a single PNG image, not animated GIF data. It is displayed as booth-overview.png; the booth-lighting gallery slot remains available for the original animation.
  Advertising QR codes are illustrative mockup graphics, not verified links.
