// Maakt de tekeningen voor het nieuwe Springland met de OpenAI-beeld-API.
// Draait in GitHub Actions (workflow "Sprites maken"), met de sleutel als secret OPENAI_API_KEY.
// De sleutel staat nooit in de code. Uitvoer: prototypes/springland-sprites/bron/<opdracht>.png
//
// Omgeving:
//   OPDRACHT  alles | held | delen | poses | wereld | bomen | grond | dingen | level (komma's mogen: "held,poses")
//   MODEL     standaard gpt-image-2.6-sunburst (fijn detail); gpt-image-2.6-flare is sneller
//   HELD      bestandsnaam van het hoofdpersonage dat als voorbeeld dient (standaard held.png)
//   BATCH     nee | start | haal: via de batch-API, half de prijs; niet klaar na 20 minuten, dan later 'haal'
//   EXTRA     extra zin die achter elke opdracht komt (om bij te sturen)
import { mkdir, readFile, writeFile, access, rm } from 'node:fs/promises';
import { join } from 'node:path';

const SLEUTEL = process.env.OPENAI_API_KEY;
if (!SLEUTEL) { console.error('Geen OPENAI_API_KEY gevonden. Zet hem als repository secret.'); process.exit(1); }
const MODEL = process.env.MODEL || 'gpt-image-2.6-sunburst';
const MAP = process.env.MAP || 'prototypes/springland-sprites/bron';
const HELDMAP = 'prototypes/springland-sprites/bron';
const HELD = process.env.HELD || 'held.png';
const EXTRA = (process.env.EXTRA || '').trim();

const STIJL = 'Original character art for a children\'s 2D side-scrolling platform game. Premium hand-painted 2D cartoon style: ' +
  'soft painterly shading, gentle warm light, subtle brush texture, clean confident dark plum outline with varying thickness, ' +
  'rich saturated colours, appealing rounded shapes, big expressive eyes. It must look like high-end hand-drawn game art: not vector clip-art, ' +
  'not 3D render, not pixel art, not anime. No text, no letters, no logos, no watermark, no signature.';

const FIGUUR = 'The hero is an original friendly little toy robot, built from chunky smooth plastic and painted wood building pieces, like a beloved toy ' +
  'from a construction kit that came alive. Childlike and cute proportions: a big rounded-box head (about 40 percent of the body height), a small blocky ' +
  'torso, short sturdy limbs made of separate rounded blocks joined by clearly visible round ball joints at shoulders, elbows, hips and knees, simple ' +
  'mitten-like gripper hands and big chunky boots. Colours: warm orange body, cream-white face plate, dark-blue legs, teal joints, small yellow round button ' +
  'on the chest. Big round expressive glossy eyes on the face plate, a small happy smile, a short springy antenna with a glowing yellow ball on top, ' +
  'a wind-up key on the back, and a long red knitted scarf whose tail trails behind. Tiny scratches and worn edges make it feel like a real, loved toy. ' +
  'Completely original design: no studs or knobs on top of the pieces, no cylindrical minifigure head, no claw-shaped minifigure hands, no resemblance to any existing toy brand or film robot.';

const WERELD = STIJL.replace('Original character art', 'Original level art').replace(' big expressive eyes.', '') + '\n' +
  'The reference image shows the hero. Use it ONLY to match the painting style, outline and level of detail; do not draw the hero or any robot. ' +
  'The world is an enchanted forest handmade from toys and craft materials: painted wood, felt, knitted wool, buttons, stitches and cardboard. Cosy, magical, friendly for young children.';

const OPDRACHTEN = {
  held: {
    soort: 'maak', size: '1024x1536', background: 'transparent',
    prompt: `${STIJL}\n${FIGUUR}\nFull body, strict side view (profile) facing right, standing relaxed with a slight smile, arms hanging loosely, ` +
      'feet slightly apart. The whole character fits in the frame with a generous margin. Fully transparent background, no ground, no shadow, no glow or halo around the character.'
  },
  delen: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nUsing exactly the character in the reference image (same face, colours, proportions and line style), create a cut-out ` +
      'animation parts sheet for 2D skeletal animation, like a paper puppet. Draw every body part separately, all in strict side view facing right, ' +
      'at the same scale as the reference, on a fully transparent background, with clear empty space between the parts (nothing touches or overlaps). ' +
      'Each part is complete with its own outline and has rounded extra material at the joints so it can rotate without gaps:\n' +
      '1) head with face plate, eyes open and gentle smile, without antenna and without neck;\n2) the same head with the mouth open in a happy shout;\n' +
      '3) the same head with closed eyes and a calm smile;\n4) antenna with the yellow ball, upright;\n5) torso with button, without head, arms, legs or key;\n' +
      '6) wind-up key;\n7) upper arm block with its shoulder ball joint, hanging straight down;\n8) forearm block with elbow joint and gripper hand, straight down;\n' +
      '9) thigh block with hip joint, straight down;\n10) lower leg block with knee joint, straight down, without boot;\n11) one chunky boot in side view;\n' +
      '12) the red scarf wrapped around the neck (only the ring);\n13) the long red scarf tail, lying straight and horizontal.\n' +
      'Arrange them in a neat grid. No labels, no numbers, no text.'
  },
  poses: {
    soort: 'bewerk', size: '2560x1024', background: 'transparent',
    prompt: `${STIJL}\nUsing exactly the character in the reference image, draw a row of four key poses of this same character, strict side view facing right, ` +
      'same scale, evenly spaced, nothing overlapping, fully transparent background: 1) standing idle, 2) running mid-stride, leaning forward with the ' +
      'scarf flying back, 3) jumping upwards with one knee up and one arm reaching up, 4) falling with both arms up and legs dangling. No text.'
  },
  // De wereld: een knutselbos. De robot dient alleen als voorbeeld voor de schilderstijl.
  wereld: {
    soort: 'bewerk', size: '2048x1152', background: 'opaque',
    prompt: `${WERELD}\nPaint the FAR BACKGROUND of the level: a wide, dreamy view with a soft glowing late-afternoon sky in turquoise, pale gold and a hint of pink, ` +
      'cotton-wool clouds hanging on thin threads, distant rounded hills of layered felt with stitched seams, hazy far-away trees. Low contrast and slightly hazy ' +
      'so that a bright orange character stands out in front. No characters, no foreground ground, no platforms, no text.'
  },
  bomen: {
    soort: 'bewerk', size: '2048x1024', background: 'transparent',
    prompt: `${WERELD}\nPaint a MIDDLE LAYER for parallax scrolling: a row of five different whimsical trees and bushes standing side by side on the bottom edge: carved wooden trunks, ` +
      'round crowns of teal and blue-green felt, knitted wool and patchwork fabric with buttons and stitches. Cool muted teal, blue-green and violet colours, slightly hazy. ' +
      'All trees are complete and none is cut off at the left, right or top edge. Fully transparent background, no ground, no characters, no text, no glow.'
  },
  grond: {
    soort: 'bewerk', size: '2048x768', background: 'transparent',
    prompt: `${WERELD}\nPaint ONE long GROUND STRIP seen exactly from the side, filling the full width from the left edge to the right edge and continuing beyond both edges: ` +
      'a thick lush top layer of bright green felt and wool grass with a perfectly straight horizontal top line, stitched along its hanging scalloped edge, over a body of warm ' +
      'brown wooden planks and patchwork fabric with a few buttons and stitches. The body continues evenly to the bottom edge. No flowers. Transparent above the grass. No characters, no text.'
  },
  dingen: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${WERELD}\nPaint a SHEET OF SEPARATE GAME OBJECTS, exactly from the side, with wide empty space between them (nothing touches), on a fully transparent background, in a neat grid: ` +
      '1) a wide floating island with a straight flat top of green felt grass and a rounded underside of wooden planks and patchwork, hanging threads below; ' +
      '2) a bouncy mushroom with a wide red velvet cushion cap with cream fabric dots and a short wooden stem on a metal spring; 3) a square wooden toy crate block with rounded corners, without letters; ' +
      '4) a round teal wool bush; 5) a tall felt flower with a button heart; 6) a small group of three felt flowers; 7) a tuft of woollen grass; 8) a glowing golden star-shaped button. No labels, no text, no characters.'
  },
  // Alles wat het eerste level nog nodig heeft: beestjes in losse stukken, hindernis, vlaggetje, eindpunt.
  level: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${WERELD}\nPaint a SHEET OF SEPARATE GAME OBJECTS, exactly from the side, with wide empty space between them (nothing touches or overlaps), on a fully transparent background, in a neat grid of three rows. ` +
      'Row 1: 1) a funny grumpy little creature that is just a round ball of purple knitted wool, facing left, with two big glossy eyes under one thick frowning felt eyebrow and a small pouting mouth, WITHOUT any feet, legs or arms; ' +
      '2) one single big yellow wooden foot in side view, toe pointing left (the foot of that creature, drawn separately); 3) a chubby felt bumblebee facing left with a round striped yellow and plum body, a button eye with a sleepy grumpy eyelid, WITHOUT wings; ' +
      '4) one single translucent pale-blue organza wing with a stitched edge, pointing up, separately. ' +
      'Row 2: 5) a long low bramble of tangled dark crimson yarn with many pointed wooden thorns sticking up, flat bottom, about four times as wide as high; ' +
      '6) a wide thin wooden plank platform with a flat top of green felt and a rope loop at each end, about four times as wide as high; 7) a big shiny golden toy gear wheel with a heart-shaped hole in the middle; 8) a plump red felt heart with cream stitches. ' +
      'Row 3: 9) a tall striped wooden pole on a round base, without a flag; 10) a triangular orange felt pennant flag with a yellow button, pointing right, separately; ' +
      '11) a large cosy finish gate: a round-arched wooden door set in a hollow tree stump with a mushroom roof of red velvet, warm light behind the small round window and two hanging lanterns. No labels, no text, no robots.'
  },
  // Knutselland: de wereldkaart, de eindbaas en twee andere omgevingen.
  kaart: {
    soort: 'bewerk', size: '2048x1152', background: 'opaque',
    prompt: `${WERELD}\nPaint a WORLD MAP for level selection: one wide cosy craft island seen from a high three-quarter bird's-eye view, floating in a sea of blue wavy corduroy fabric with stitched waves. ` +
      'One single continuous wide cream-coloured felt path with dashed stitches winds from the lower left edge to the upper right, clearly visible and never hidden, connecting EXACTLY FIVE round flat empty wooden discs (blank, no numbers, all the same size, evenly spread, each about 6 percent of the image width) lying on the path. ' +
      'Around the discs from left to right: first a felt meadow with flowers and yarn bushes; second a grove of patchwork trees; third a cluster of hills with cotton clouds and hanging swings on strings; fourth a giant toy workshop of cardboard boxes, pencils, thread spools and a desk lamp; ' +
      'fifth a playful cardboard-and-wood castle gate shaped like a big stapler with lanterns. Keep the area directly around every disc open. Leave calm sea in the upper left corner. No characters, no numbers, no text, no letters.'
  },
  baas: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${WERELD}\nPaint a SHEET OF SEPARATE CUT-OUT ANIMATION PARTS, exactly from the side, with wide empty space between them (nothing touches or overlaps), fully transparent background, neat grid of three rows. The parts belong to one funny, grumpy but child-friendly boss: a crocodile that is a giant green painted wooden toy STAPLER on wheels, facing LEFT. ` +
      'Row 1: 1) the UPPER JAW with head, long and wide: green wooden stapler arm with a row of small rounded cream wooden teeth below, a nostril at the left tip, one big glossy angry eye with a thick brow near the right end, a rounded hinge at the far right, orange felt spikes along the back; ' +
      'Row 2: 2) the LOWER JAW with body and base, same length: long flat green wooden stapler base with a cream belly, a row of small rounded teeth on top at the left half, a round brass hinge at the far right, WITHOUT wheels; 3) one chunky orange wooden wheel with a yellow button centre; 4) a stubby curled green wooden tail with stitched felt spikes, pointing right. ' +
      'Row 3: 5) one big shiny silver toy staple with rounded tips, like a wide letter-U bracket lying with its legs pointing left; 6) a rolling wave of curled paper strips in red, yellow and teal, flat bottom; 7) a round wooden map button, orange, glossy, blank, seen slightly from above; 8) the same map button in grey-blue with a small brass padlock on it; 9) a small gold crown made of felt; ' +
      '10) a glowing round badge showing a red knitted scarf spinning like a propeller. No text, no numbers, no robots.'
  },
  wolken: {
    soort: 'bewerk', size: '2048x1152', background: 'opaque',
    prompt: `${WERELD}\nPaint the FAR BACKGROUND of a level high in the sky: a bright dreamy morning sky in soft blue and warm peach, many fluffy cotton-wool clouds hanging on thin threads, distant paper kites, knitted hot-air balloons and tiny floating felt islands far away. ` +
      'Low contrast and slightly hazy so that a bright orange character stands out in front. No characters, no foreground ground, no platforms, no text.'
  },
  werkplaats: {
    soort: 'bewerk', size: '2048x1152', background: 'opaque',
    prompt: `${WERELD}\nPaint the FAR BACKGROUND of a level inside a huge cosy toy workshop at night, seen from the side at toy height: a big round window with a deep blue starry sky and moon, wooden shelves with jars of buttons, balls of wool and cardboard boxes, strings of warm little lights, soft lamp glow. ` +
      'Low contrast, deep violet, blue and warm amber, slightly hazy so that a bright orange character stands out in front. No characters, no foreground, no table edge, no text.'
  },
  potloden: {
    soort: 'bewerk', size: '2048x1024', background: 'transparent',
    prompt: `${WERELD}\nPaint a MIDDLE LAYER for parallax scrolling inside a toy workshop at night: a row of giant craft objects standing side by side on the bottom edge: a jar with coloured pencils and brushes, a tall thread spool, a stack of cardboard boxes with a star cut out, a big ball of wool with knitting needles, a glue bottle, a desk lamp with a warm bulb. ` +
      'Muted violet and blue-teal colours with small amber highlights, slightly hazy. All objects are complete and none is cut off at the left, right or top edge. Fully transparent background, no ground, no characters, no text.'
  },
  tafel: {
    soort: 'bewerk', size: '2048x768', background: 'transparent',
    prompt: `${WERELD}\nPaint ONE long GROUND STRIP seen exactly from the side, filling the full width from the left edge to the right edge and continuing beyond both edges: ` +
      'a thick top layer of purple-blue felt cutting mat with a perfectly straight horizontal top line and a scalloped stitched hanging edge, over a body of stacked cardboard, wooden drawers with small brass knobs, folded fabric and rulers without numbers in warm brown, ' +
      'dusty pink and teal. The body continues evenly to the bottom edge. Transparent above the mat. No characters, no text, no numbers.'
  }
};

// Het startscherm van de kinderen: een speelgoedkamer (docs/startscherm-kamer.md). Uitvoer in MAP=prototypes/startscherm/bron.
const KAMER = STIJL.replace('Original character art for a children\'s 2D side-scrolling platform game', 'Original art for the living home screen of a premium children\'s game').replace(' big expressive eyes.', '') + '\n' +
  'The reference image shows the hero, a small toy robot. Use it ONLY to match the painting style, outline and level of detail; do not draw the hero or any robot. ' +
  'The world is a cosy handmade toy workshop where a small toy robot lives among giant craft materials: painted wood, felt, knitted wool, buttons, stitches and cardboard. Magical, rich and lavish, friendly for young children.';
const LOS = 'with wide empty space between them (nothing touches or overlaps), on a fully transparent background, in a neat grid, soft neutral daylight from the upper left, no cast shadow on the ground, no glow or halo';
Object.assign(OPDRACHTEN, {
  kamer: {
    soort: 'bewerk', size: '2048x1152', background: 'opaque',
    prompt: `${KAMER}\nPaint the EMPTY ROOM as a stage, straight frontal view at toy height. A richly detailed attic toy workshop with carved wooden beams and a painted plank wall with a little patchwork wallpaper in warm honey, teal and soft plum. ` +
      'In the centre, slightly above the middle, one very large round wooden window with a cross-shaped frame and big button ornaments. The glass panes of the window are completely filled with one flat uniform pure magenta colour (#FF00FF), without any reflection, gradient, scenery or texture, because they will be cut out later. ' +
      'Left and right of the window: deep wooden shelves full of jars with buttons, balls of wool, thread spools, wooden toys and cardboard boxes. Along the ceiling hangs a garland of about ten round glass light bulbs, all switched OFF, clearly visible and evenly spaced, with a few felt pennants. ' +
      'The lower 32 percent of the image is a wide, EMPTY wooden plank floor with a big flat round felt rug in the middle, seen slightly from above; nothing stands on the floor. Bright neutral daylight, clear readable colours, no lamps switched on, no characters, no text, no letters, no magenta anywhere else.'
  },
  taken: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${KAMER}\nPaint a SHEET OF NINE SEPARATE OBJECTS in three rows of three, seen from the front and slightly from above, all about the same size, chunky and instantly recognisable for a four-year-old, ${LOS}: ` +
      'Row 1: 1) a small set table: a plate with fork, knife and a cup on a gingham felt placemat; 2) an open wooden toy chest overflowing with toys (ball, blocks without letters, teddy bear); 3) an open school exercise book with a chunky pencil lying on it. ' +
      'Row 2: 4) a stack of three thick storybooks with a ribbon bookmark; 5) a toothbrush and a tube of toothpaste standing in a cheerful striped cup; 6) a potted plant with a small teal watering can beside it. ' +
      'Row 3: 7) a small red children\'s bicycle in side view; 8) a wire dish rack with clean plates and cups; 9) neatly folded striped pyjamas with a small nightcap on top. No labels, no text, no characters.'
  },
  trein: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${KAMER}\nPaint a SHEET OF SEPARATE CUT-OUT ANIMATION PARTS for a painted wooden toy train, exactly from the side, ${LOS}. ` +
      'Row 1: 1) a charming chunky steam locomotive facing RIGHT, red and teal painted wood with a brass funnel, a button headlamp, a cab with a small round window and a felt roof, WITHOUT any wheels, flat underside; 2) one round wooden wheel with a yellow button hub, seen exactly from the side. ' +
      'Row 2: 3) a low open flat wagon of painted honey-coloured wood with a low railing, stitched felt trim and small hooks at both ends, about twice as wide as high, EMPTY, WITHOUT wheels; 4) one white cotton-wool puff of steam; 5) a small railway signal: a striped wooden post with one round green glass lamp. ' +
      'Row 3: 6) one long perfectly straight horizontal strip of wooden toy railway track seen from the side and slightly from above, over the full width of the image, with evenly spaced sleepers, which continues beyond both edges. No text, no numbers, no characters.'
  },
  leren: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${KAMER}\nPaint a SHEET OF EIGHT SEPARATE OBJECTS in two rows of four, seen from the front, lavish and inviting like doors to an adventure, ${LOS}: ` +
      'Row 1: 1) a big colourful wooden abacus on a sturdy stand with rows of felt and button beads; 2) a giant open pop-up storybook standing upright, with a little paper forest and castle rising from its pages; 3) a wooden easel with an empty dark green chalkboard, a piece of chalk and a sponge on its ledge; ' +
      '4) an arched little wooden stage gate with red velvet curtains half open and a sunny felt meadow visible behind it. ' +
      'Row 2: 5) two big square felt memory cards leaning against each other, one showing a strawberry and one showing the stitched back; 6) a wooden jigsaw puzzle of a hot-air balloon with one piece lying loose beside it; 7) a big empty round glass jar with a cork lid and a stitched ribbon, transparent glass; ' +
      '8) a tiny market stall with a striped red and cream awning and a few wrapped gifts on the counter. No labels, no text, no letters, no numbers, no characters.'
  },
  knoppen: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${KAMER}\nPaint a SHEET OF SEPARATE USER INTERFACE PIECES for the game, exactly from the front, tactile and three-dimensional like real handmade toys, ${LOS}: ` +
      'Row 1: 1) a large wide rectangular panel, about 1.6 times as wide as high: a cream felt sheet with stitched edge in a chunky rounded wooden frame with a brass screw in each corner, EMPTY; 2) a wide wooden plank sign, about 3 times as wide as high, hanging from two short ropes, EMPTY. ' +
      'Row 2: 3) a wide pill-shaped puffy green felt cushion button with stitched edge, about 2.5 times as wide as high, EMPTY; 4) the same pill-shaped cushion button in cream, EMPTY; 5) a round puffy green cushion button with a thick white felt check mark; 6) a round puffy blue cushion button with a white felt loudspeaker. ' +
      'Row 3: 7) a round wooden button disc, orange painted rim, EMPTY; 8) a small wooden hourglass with golden sand; 9) a closed cream envelope with a red heart button; 10) a warm glowing round light bulb, switched on; 11) a golden stitched star-shaped felt medal with a red ribbon. No text, no letters, no numbers, no characters.'
  }
});

// Het haar krijgt in de app de kleur die het kind koos: overal hetzelfde bruin, en geen geel dat op de huid lijkt.
const HAARREGEL = 'All hair is the same plain light brown. Below every hat there is only a short, narrow rim of that same hair at the sides, always in exactly the same place. No golden yellow in the hair or hats, so that they stay clearly different from the yellow skin.';

// De taakkamer en het figuurtje van het kind als buddy (docs/startscherm-kamer.md).
const KINDJE = 'an original friendly eight-year-old boy as a handmade toy doll in the same premium hand-painted style: cute childlike proportions with a big round head (about 40 percent of the total height), ' +
  'fair skin, rosy cheeks, big glossy warm brown eyes, small nose, a cheerful smile, simple small hands, sturdy short legs';
Object.assign(OPDRACHTEN, {
  kind: {
    soort: 'bewerk', size: '1024x1536', background: 'transparent',
    prompt: `${KAMER.replace('do not draw the hero or any robot', 'do not draw the robot')}\nDraw ${KINDJE}. Short tousled blond-brown hair. He wears a plain light grey T-shirt, blue jeans and red sneakers. ` +
      'Full body, FRONT VIEW, looking straight at the viewer, standing upright and symmetrical, legs slightly apart, both arms hanging straight down a little away from the body. The whole figure fits with a generous margin. Fully transparent background, no ground, no shadow, no glow, no text.'
  },
  kinddelen: {
    soort: 'bewerk', voorbeeld: 'kind.webp', size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nUsing exactly the boy in the reference image (same face, colours, proportions, outline and painting style), create a cut-out animation parts sheet for 2D skeletal animation, like a paper puppet. ` +
      'Everything in strict front view, all at the same scale, on a fully transparent background, with clear empty space between the parts (nothing touches or overlaps). Each part is complete with its own outline and has rounded extra material at the joints so that it can rotate without gaps. Neat grid of three rows:\n' +
      'Row 1, three heads of identical size and shape, completely BALD without any hair, with ears, without neck: 1) eyes open, gentle smile; 2) eyes open, mouth open in a happy cheer; 3) eyes closed, calm smile.\n' +
      'Row 2: 4) the short tousled blond-brown hair as one separate wig piece, seen from the front, exactly the size that fits these heads; 5) torso with short neck wearing the plain light grey T-shirt, WITHOUT arms, head and legs; 6) hips piece of the blue jeans with a belt line, without legs.\n' +
      'Row 3: 7) one short light grey T-shirt sleeve with rounded shoulder, hanging straight down; 8) one bare arm from upper arm to closed relaxed hand, hanging straight down; 9) one bare arm of the same length with an open waving hand, straight down; 10) one straight leg in blue jeans, without shoe; 11) one red sneaker in front view. No labels, no text.'
  },
  kleren: {
    soort: 'bewerk', voorbeeld: 'kinddelen.webp', size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe reference image is the cut-out parts sheet of a paper puppet boy. Paint a WARDROBE SHEET of separate pieces that fit exactly on that puppet, strict front view, same scale as the reference, same style and outline, on a fully transparent background, with wide empty space between the pieces (nothing touches or overlaps). No head, face, skin or body visible, only the empty items. Three rows of four:\n` +
      'Row 1, wigs that fit the bald heads: 1) curly dark brown hair; 2) spiky light blond hair; 3) long straight chestnut hair with a fringe, down to the shoulders; 4) black hair with two buns.\n' +
      'Row 2, headwear worn on top of the head: 5) a red baseball cap seen from the front; 6) a green felt dinosaur hood with small spikes, open for the face; 7) a golden felt crown with buttons; 8) a silver toy knight helmet with raised visor and a red plume.\n' +
      'Row 3, tops covering exactly the torso part, WITHOUT sleeves and without arms: 9) an orange hoodie with a small dinosaur silhouette; 10) a blue racing jacket with a white stripe and a blank number patch; 11) a football shirt with green and white vertical stripes; 12) a warm knitted red sweater with a cream star. No labels, no text, no numbers.'
  },
  // Schuin van opzij, met dezelfde onderdelen als het robotje: past op het skelet van Springland en op dat van de kamers.
  schuin: {
    soort: 'bewerk', voorbeeld: ['kinddelen.webp', '../../springland-sprites/bron/delen.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference is the paper-puppet parts sheet of a toy boy in front view. The second reference is the parts sheet of a toy robot that walks and jumps to the RIGHT in a side-scrolling game. ` +
      'Paint a new cut-out animation parts sheet of exactly THE BOY from the first reference (same face, colours, outline and painting style), turned to walk to the RIGHT and jointed like the robot of the second reference, with the same limb lengths and thickness as the robot parts. ' +
      'The heads are in friendly THREE-QUARTER VIEW turned to the right: both big eyes visible, nose pointing right, one ear visible at the left side. The body parts are in side view facing right. ' +
      'All at one consistent scale, fully transparent background, wide empty space between the parts (nothing touches or overlaps). Every part is complete with its own outline and rounded extra material at the joints so that it can rotate without gaps. No teal ball joints, nothing of the robot itself. Neat grid of three rows:\n' +
      'Row 1, three heads of identical size, shape and angle, completely BALD, without neck: 1) eyes open, gentle smile; 2) eyes open, mouth open in a happy cheer; 3) eyes closed, calm smile; and 4) the short tousled blond-brown hair as one separate wig piece in the same three-quarter view, fitting exactly on these heads.\n' +
      'Row 2: 5) torso in the plain light grey T-shirt with a short neck, side view, WITHOUT any sleeve, arm, head or legs; 6) the upper arm covered by a loose light grey short sleeve with rounded shoulder, a bit of bare skin and the elbow at the bottom, straight down; 7) the bare forearm with elbow and relaxed small hand, straight down; 8) the hips and seat of the blue jeans with belt line, side view, without legs.\n' +
      'Row 3: 9) the thigh in blue jeans with rounded hip and knee, straight down; 10) the lower leg in blue jeans with rounded knee and rolled-up cuff, straight down, without shoe; 11) one chunky red sneaker in side view with the toe pointing right. No labels, no text.'
  },
  schuinkleren: {
    soort: 'bewerk', voorbeeld: ['schuin.webp', 'kleren.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference is the parts sheet of a paper-puppet boy turned three-quarters to the RIGHT. The second reference is his wardrobe in front view. Repaint exactly the twelve pieces of that wardrobe, in the same order and grid of three rows of four, but turned three-quarters to the RIGHT so that each piece fits exactly on the heads and on the side-view torso of the first reference, at the same scale as those parts. ` +
      'Wigs and headwear have the angle of the heads, with the opening for the face at the right. The tops cover exactly the side-view torso, without sleeves, arms or neck. Same design, colours, style and outline as the wardrobe. Fully transparent background, wide empty space between the pieces (nothing touches or overlaps). No head, face, skin or body, only the empty items. No labels, no text.'
  },
  // Het blokjesmannetje dat de kinderen nu al hebben (nu.png), geschilderd. Hoofd met haar of hoed is één stuk; het gezicht ligt er los op.
  blok: {
    soort: 'bewerk', voorbeeld: ['nu.webp', 'schuin.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference shows the simple flat drawings of the children\'s own avatar: a blocky toy man with a rounded-square warm yellow head, simple dot eyes, a torso that widens towards the bottom, sleeves, round yellow ball hands, blocky legs and white block shoes. ` +
      'The second reference is a parts sheet in the wanted painting style, outline, viewing angle and arrangement. Paint a new cut-out animation parts sheet of THE BLOCKY TOY MAN: same recognisable blocky shapes and proportions as the first reference, but as a premium hand-painted chunky wooden toy with bevelled edges, soft highlights and tiny worn scratches. ' +
      'He is turned to walk to the RIGHT: head and torso in slight three-quarter view to the right, limbs in side view. Original design: no studs, no cylindrical head, no claw or C-shaped hands, no resemblance to an existing toy brand. ' +
      'Consistent scale, fully transparent background, wide empty space between parts (nothing touches or overlaps), every part complete with its own dark outline. Neat grid of three rows:\n' +
      'Row 1: 1) the bald rounded-box head, warm yellow, COMPLETELY BLANK without any face, ears or hair, with a short neck block below; 2) only the face features, floating without head: two big glossy dark oval eyes with highlights, small brows, rosy cheeks and a gentle smile; 3) only the face features: the same eyes and an open happy cheering mouth; 4) only the face features: closed happy curved eyes and a smile.\n' +
      'Row 2: 5) the torso, a chunky block that widens towards the bottom, in a plain bright blue shirt, without arms, neck and head; 6) the upper arm in a bright blue sleeve, rounded at shoulder and elbow, straight down; 7) the forearm in a bright blue sleeve ending in a round yellow mitten hand, straight down; 8) the hip block in dark jeans blue, side view.\n' +
      'Row 3: 9) blocky thigh in jeans blue with rounded hip and knee, straight down; 10) blocky lower leg in jeans blue with rounded knee, straight down, without shoe; 11) one chunky white block shoe in side view, toe to the right. No labels, no text.'
  },
  blokhoofden: {
    soort: 'bewerk', voorbeeld: ['blok.webp', 'schuinkleren.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference is the parts sheet of a blocky wooden toy man. Paint a sheet with three rows of four pieces, in exactly the same style, outline and viewing angle, transparent background, wide empty space between pieces (nothing touches or overlaps).\n` +
      'Rows 1 and 2: EIGHT TIMES exactly the same blank yellow rounded-box head with neck from the first reference, same size, same angle, same position in its cell, each time wearing one snug chunky hairpiece or hat that fits the box shape of the head perfectly like a moulded toy piece, sits straight and low on the head, and leaves the whole front of the face free. The face is COMPLETELY BLANK yellow: no eyes, no mouth, no cheeks.\n' +
      'Row 1: 1) short tousled light brown hair; 2) long chestnut hair with a fringe; 3) dark brown hair in two pigtails with red ties; 4) short curly black hair.\n' +
      'Row 2: 5) a red baseball cap with the visor to the right, some light brown hair visible below the back; 6) a green dinosaur hood with yellow spikes, two eyes on top and small felt teeth along the forehead edge; 7) a golden crown with coloured buttons on short light brown hair; 8) a white racing helmet with a red stripe and open visor.\n' +
      'Row 3: four times exactly the torso block from the first reference, same size and shape, without arms: 9) orange with a green dinosaur silhouette; 10) blue racing jacket with a white band and a zip; 11) football shirt with green and white vertical stripes; 12) red knitted sweater with a cream star. No labels, no text, no numbers.'
  },
  // Recht van voren, om je om te kleden: alles past dan precies op elkaar.
  blokvoor: {
    soort: 'bewerk', voorbeeld: ['blokhoofden.webp', 'blok.webp', 'nu.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first two references are parts sheets of a blocky wooden toy man in three-quarter view; the third shows his simple flat front view. Repaint the same toy man in STRICT, SYMMETRICAL FRONT VIEW, looking straight at the viewer, in exactly the same painting style, colours and designs. Transparent background, wide empty space between the pieces (nothing touches or overlaps). A neat grid of four rows of four, every piece centred in its cell:\n` +
      'Rows 1 and 2: the same EIGHT heads as in rows 1 and 2 of the first reference, in the same order, front view: eight times exactly the same blank yellow rounded-box head with short neck, same size, with the same hairpiece or hat sitting straight and symmetrical. The faces are COMPLETELY BLANK yellow: no eyes, no mouth, no cheeks.\n' +
      'Row 3: the four torso blocks of the first reference in the same order, front view, same size and shape, narrow at the shoulders and wider at the bottom, without arms.\n' +
      'Row 4: 13) the same torso block in plain bright blue; 14) one whole straight arm in a plain bright blue sleeve with a round yellow mitten hand at the bottom, hanging down; 15) the hip block and both straight legs in jeans blue together as one piece, without shoes; 16) the pair of white block shoes, seen from the front, side by side. No labels, no text, no numbers.'
  },
  // Ronde 4 (via batch): nieuwe stukken, met de id's van src/data/figuurtje.ts in volgorde. Eerst schuin, daarna dezelfde stukken van voren.
  // stekels, pony, staartjes, muts, konijn, heksenhoed, kerstmuts, piratenhoed, koptelefoon, bouwhelm, uilenmuts, robothelm
  hoofden2: {
    soort: 'bewerk', voorbeeld: ['blokhoofden.webp', 'blok.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference shows heads of a blocky wooden toy man wearing hair or hats, the second his body parts. Paint a new sheet: a neat grid of three rows of four, TWELVE TIMES exactly the same blank yellow rounded-box head with neck as in the first reference, ` +
      'same size, same three-quarter angle to the right, same position in its cell, each wearing one NEW snug chunky hairpiece or hat that fits the box shape perfectly like a moulded toy piece, straight and low, leaving the whole front of the face free. The face is COMPLETELY BLANK: no eyes, no mouth, no cheeks. ' +
      `${HAARREGEL}\nRow 1: 1) spiky upright hair; 2) smooth hair with a straight fringe, ear length; 3) hair in two loose hanging pigtails with small ties, no buns; 4) a knitted blue winter beanie with a pompon.\n` +
      'Row 2: 5) a soft pink headband with two upright rabbit ears; 6) a friendly purple witch hat with a buckle and a crooked tip; 7) a red Santa-style winter hat with white fluffy rim and pompon; 8) a black pirate hat with a plain white star, no skull.\n' +
      'Row 3: 9) big teal headphones over short hair; 10) an orange construction helmet; 11) a brown knitted owl hat with big owl eyes and ear tufts; 12) a silver-blue toy robot helmet with a small antenna and open front. No labels, no text.'
  },
  // nummer8, regenjas, streep, bliksem, kerstboom, sneeuwvlok, pompoen, robotshirt, werkvest, pyjama, rendiertrui, glinsterjas
  truien2: {
    soort: 'bewerk', voorbeeld: ['blokhoofden.webp', 'blok.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe bottom row of the first reference shows four tops of a blocky wooden toy man in three-quarter view to the right; the second reference shows his body parts. Paint a new sheet with ONLY tops: a neat grid of three rows of four, TWELVE TIMES exactly the same torso block, same size, shape, angle and position in its cell as in the first reference, without arms, sleeves, neck, head or skin. No golden yellow that looks like the skin.\n` +
      'Row 1: 1) red sports shirt with one big white number 8 on the chest; 2) a shiny bright turquoise raincoat with a small collar, press buttons and pockets; 3) navy and white horizontal stripes; 4) dark purple with one big orange lightning bolt.\n' +
      'Row 2: 5) green knitted sweater with a small decorated fir tree; 6) light blue knitted sweater with one big white snowflake; 7) dark blue shirt with a friendly smiling orange pumpkin; 8) silver-grey robot shirt with printed buttons, dials and a small heart light.\n' +
      'Row 3: 9) an orange safety vest with silver reflective stripes over a dark blue shirt; 10) soft lilac pyjama top with a cream moon and little stars; 11) brown knitted sweater with a friendly reindeer face with a red nose; 12) a festive jacket full of tiny silver and pink sequins. Except for the number 8: no text, letters or numbers.'
  },
  // gezichten: verbaasd, knipoog, tong, stoer, zweef; benen: short (dij), blote scheen, laars, blote voet; rok, salopette, bril, cape, vuist (Springland)
  delen2: {
    soort: 'bewerk', voorbeeld: ['blok.webp', 'blokhoofden.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference is the cut-out animation parts sheet of a blocky wooden toy man who walks to the RIGHT. Paint extra parts that fit exactly on him: same scale, angle, outline and style. Transparent background, wide empty space between parts (nothing touches or overlaps), every part complete with its own outline and rounded extra material at the joints. A neat grid of four rows, every part centred in its cell:\n` +
      'Row 1, only face features floating without head, exactly the size, angle and eye style of the faces in the first reference: 1) surprised: wide open eyes, raised brows, small round open mouth; 2) a wink with one closed eye and a grin; 3) cheeky, tongue out; 4) cool and confident: lowered brows, one-sided smile.\n' +
      'Row 2: 5) one more face: squeezed-shut laughing eyes and a big open laughing mouth; 6) the thigh in a short jeans-blue trouser leg that ends above the knee, with bare yellow knee below, straight down; 7) the bare yellow lower leg with rounded knee, straight down, without foot; 8) a chunky red rubber boot in side view, toe to the right.\n' +
      'Row 3: 9) a bare blocky yellow foot in side view with simple toes, toe to the right; 10) a short flared jeans-blue skirt block that covers the hips, three-quarter view; 11) the bib and straps of jeans-blue dungarees as an overlay for the torso block, three-quarter view, nothing else; 12) round red glasses with clear empty lenses, in the angle of the head.\n' +
      'Row 4: 13) one red cape with a small collar clasp, hanging straight down flat, seen from the side it hangs from the shoulders; 14) the forearm in a bright blue sleeve exactly like the one in the first reference (same size and shape), but ending in a closed blocky yellow fist that grips something, with a visible thumb and a small round hole through the fist. No labels, no text.'
  },
  // Dezelfde stukken recht van voren, voor het omkleden.
  hoofden2voor: {
    soort: 'bewerk', voorbeeld: ['hoofden2.webp', 'blokvoor.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference shows twelve heads of a blocky wooden toy man in three-quarter view. The second reference shows how the same toy man looks in strict front view. Repaint the TWELVE heads of the first reference in the same order and grid of three rows of four, in STRICT SYMMETRICAL FRONT VIEW exactly like the heads in the second reference: twelve times the same blank yellow rounded-box head with short neck, same size, same position in its cell, with the same hair or hat sitting straight. The faces are COMPLETELY BLANK. ${HAARREGEL} Transparent background, wide empty space between the pieces (nothing touches or overlaps). No labels, no text.`
  },
  truien2voor: {
    soort: 'bewerk', voorbeeld: ['truien2.webp', 'blokvoor.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference shows twelve tops of a blocky wooden toy man in three-quarter view. The third row of the second reference shows how his tops look in strict front view. Repaint the TWELVE tops of the first reference in the same order and grid of three rows of four, in STRICT SYMMETRICAL FRONT VIEW with exactly the same torso block shape and size as the tops in the second reference, narrow at the shoulders and wider at the bottom, without arms, sleeves, neck or skin. Same designs and colours. Transparent background, wide empty space between the pieces (nothing touches or overlaps). Except for the number 8: no text, letters or numbers.`
  },
  // benen in short, blote benen met rok, salopette, bril; laarzen, blote voeten, cape, toverstaf; voetbal, knuffelbeer, verrekijker, zaklamp
  delen2voor: {
    soort: 'bewerk', voorbeeld: ['blokvoor.webp', 'delen2.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${STIJL}\nThe first reference shows a blocky wooden toy man in strict front view (heads, tops, torso, arm, legs, shoes). The second reference shows extra parts for him in side view. Paint a sheet with extra parts in STRICT SYMMETRICAL FRONT VIEW, fitting exactly on the front view parts of the first reference, same scale, outline and style. Transparent background, wide empty space between the pieces (nothing touches or overlaps), a neat grid of three rows of four:\n` +
      'Row 1: 1) hip block with both straight legs as one piece in short jeans-blue trousers, bare yellow legs below; 2) both straight bare yellow legs as one piece with a short flared jeans-blue skirt on top; 3) only the bib and straps of jeans-blue dungarees, as an overlay for the torso block; 4) round red glasses with clear empty lenses.\n' +
      'Row 2: 5) a pair of chunky red rubber boots side by side; 6) a pair of bare blocky yellow feet side by side; 7) a wide red cape as seen behind the figure, with its collar at the top; 8) a magic wand with a silver star, upright.\n' +
      'Row 3, loose objects to hold in the hand: 9) a classic white football with dark patches; 10) a small brown teddy bear; 11) a pair of toy binoculars; 12) a red toy torch, upright. No labels, no text.'
  },
  // Ronde 5 (via batch), voor de app zelf: bed, hond, wasmand, schoenen (taken); ezel, spelkast, wekker, poppenhuis (deuren naar schermen);
  // verfpotten, dagboek, wensbrief, dierenmand; spaarvarken, sleutel, spiegel, bord met stolp
  dingen2: {
    soort: 'bewerk', voorbeeld: ['taken.webp', 'leren.webp'], size: '2048x1536', background: 'transparent',
    prompt: `${KAMER}\nThe references show painted toy-room objects. Paint a NEW SHEET OF SIXTEEN SEPARATE OBJECTS in exactly the same style, in a neat grid of four rows of four, seen from the front and slightly from above, all about the same size, chunky and instantly recognisable for a four-year-old, every object centred in its cell with wide empty space around it (nothing touches or overlaps), ${LOS}: ` +
      'Row 1: 1) a small neatly made wooden bed with a patchwork blanket and pillow; 2) a friendly sitting brown-and-white toy puppy next to a full food bowl; 3) a wicker laundry basket with folded colourful clothes; 4) a pair of red children\'s shoes neatly side by side on a small mat. ' +
      'Row 2: 5) a wooden painting easel with a half coloured picture of a simple flower and jars of coloured pencils; 6) a low wooden cupboard full of colourful game boxes, dice, a ball and pawns; 7) a round red alarm clock with two bells, a face with plain tick marks and no numbers; 8) a cosy wooden doll house with a red roof and small windows. ' +
      'Row 3: 9) three open pots of paint (blue, pink, green) with a wide brush; 10) a closed thick diary with a heart-shaped clasp and a ribbon; 11) a rolled-open blank paper wish list with a red heart on top and a small wrapped gift beside it; 12) a round pet basket with a soft cushion and a paw print on the front. ' +
      'Row 4: 13) a cheerful pink ceramic piggy bank; 14) one big old brass key on a red ribbon; 15) an oval standing dressing mirror in a carved wooden frame with a hat hanging on its corner; 16) a dinner plate under a shiny metal cloche with a little steam, knife and fork beside it. No labels, no text, no letters, no numbers, no people.'
  },
  prikbord: {
    soort: 'bewerk', size: '2048x1536', background: 'transparent',
    prompt: `${KAMER}\nPaint a SHEET OF SEPARATE OBJECTS, exactly from the front, ${LOS}: ` +
      'Row 1: 1) one large landscape PINBOARD, about 1.7 times as wide as high: light calm cork in a chunky carved honey-wood frame with small brass corner pieces, completely EMPTY, the cork surface even and quiet; 2) a blank portrait note card, about 0.85 times as wide as high, thick cream felt-paper with a very thin stitched edge, EMPTY, WITHOUT pin; 3) one round red wooden push pin. ' +
      'Row 2, three tall arched toy-house doors of the same size, closed, each in a wooden frame with a small round window and a brass knob: 4) a blue door with a carved wooden pencil and an open book above the arch; 5) a red door with a carved wooden puzzle piece and a ball above the arch; 6) a green door with a carved wooden house and a heart above the arch; ' +
      '7) a round golden approval badge made of felt with a thick white check mark. No text, no letters, no numbers, no characters.'
  },
  taakkamer: {
    soort: 'bewerk', size: '2048x1152', background: 'opaque',
    prompt: `${KAMER}\nPaint a CALM, EMPTY ROOM as a stage, straight frontal view at toy height: a cosy attic toy workshop with a wide quiet wall of softly painted teal planks. The whole middle and right part of the wall is EMPTY and uncluttered, low in contrast, because a big board will hang there. ` +
      'High on the wall at about one fifth of the image width from the left one medium round wooden window; its glass is completely filled with one flat uniform pure magenta colour (#FF00FF) without any reflection or scenery, because it will be cut out later. ' +
      'One thin wooden shelf far left under the window with two jars of buttons and one ball of wool; carved wooden beams along the ceiling with a garland of about ten round glass light bulbs, all switched OFF, evenly spaced. ' +
      'The lower 28 percent is a wide, EMPTY honey-coloured plank floor with a long low felt rug, seen slightly from above. Bright neutral daylight, soft and harmonious, few objects, no lamps switched on, no characters, no text, no magenta anywhere else.'
  }
});

// De prenten bij de verhalen: één blad van 3 × 3 vakken per verhaal (docs/prenten.md). MAP=prototypes/verhalen/bron, opdracht = 'verhaal-45'.
const { BLADEN, bladPrompt } = await import('./verhalen.mjs');
for (const [naam, blad] of Object.entries(BLADEN)) OPDRACHTEN[naam] = { soort: 'bewerk', voorbeeld: blad.voorbeeld, size: '2304x1440', background: 'opaque', prompt: bladPrompt(blad) };

async function bestaat(p) { try { await access(p); return true; } catch { return false; } }

async function vraag(pad, lichaam) {
  for (let poging = 1; poging <= 3; poging++) {
    const r = await fetch(`https://api.openai.com/v1/images/${pad}`, {
      method: 'POST', headers: { Authorization: `Bearer ${SLEUTEL}`, 'Content-Type': 'application/json' }, body: JSON.stringify(lichaam)
    });
    const tekst = await r.text();
    if (r.ok) return JSON.parse(tekst);
    console.error(`Poging ${poging}: HTTP ${r.status}: ${tekst.slice(0, 600)}`);
    if (r.status < 500 && r.status !== 429) break;
    await new Promise((ok) => setTimeout(ok, 8000 * poging));
  }
  throw new Error(`${pad} mislukt`);
}

/** Het verzoek voor een opdracht: [pad, inhoud]. */
async function verzoek(naam) {
  const o = OPDRACHTEN[naam];
  if (!o) throw new Error(`Onbekende opdracht: ${naam}`);
  const prompt = EXTRA ? `${o.prompt}\n${EXTRA}` : o.prompt;
  const lichaam = { model: MODEL, prompt, size: o.size, quality: 'high', background: o.background, output_format: 'png', n: 1 };
  if (o.soort !== 'bewerk') return ['generations', lichaam];
  const voorbeelden = o.voorbeeld ? [o.voorbeeld].flat().map((v) => join(MAP, v)) : [join(HELDMAP, HELD)], images = [];
  for (const v of voorbeelden) {
    if (!(await bestaat(v))) throw new Error(`${naam} heeft ${v} nodig: maak dat eerst.`);
    images.push({ image_url: `data:image/${v.endsWith('.webp') ? 'webp' : 'png'};base64,${(await readFile(v)).toString('base64')}` });
  }
  return ['edits', { ...lichaam, images }];
}

async function bewaar(naam, antwoord, bij = {}) {
  const beeld = antwoord.data?.[0]?.b64_json;
  if (!beeld) throw new Error(`${naam}: geen beeld in het antwoord`);
  // Bewaar ook een genummerde kopie, zodat een nieuwe ronde de vorige niet wist.
  let nr = 1; while (await bestaat(join(MAP, `${naam}-${nr}.json`))) nr++;
  const o = OPDRACHTEN[naam];
  await writeFile(join(MAP, `${naam}.png`), Buffer.from(beeld, 'base64'));
  await writeFile(join(MAP, `${naam}-${nr}.json`), JSON.stringify({ model: MODEL, size: o.size, prompt: o.prompt, verbruik: antwoord.usage || null, gemaakt: new Date().toISOString(), ...bij }, null, 2));
  console.log(`Klaar: ${naam}, verbruik: ${JSON.stringify(antwoord.usage || 'onbekend')}`);
}

async function maak(naam) { const [pad, lichaam] = await verzoek(naam); await bewaar(naam, await vraag(pad, lichaam)); }

// ---------- batch: half de prijs, klaar binnen 24 uur (meestal veel sneller) ----------
const BATCHBESTAND = join(MAP, 'batch.json');
async function api(pad, opties = {}) {
  const r = await fetch(`https://api.openai.com/v1/${pad}`, { ...opties, headers: { Authorization: `Bearer ${SLEUTEL}`, ...opties.headers } });
  const tekst = await r.text();
  if (!r.ok) throw new Error(`${pad}: HTTP ${r.status}: ${tekst.slice(0, 600)}`);
  return tekst;
}
async function startBatch(namen) {
  const regels = [];
  for (const naam of namen) { const [pad, body] = await verzoek(naam); if (pad !== 'edits') throw new Error('Batch werkt hier alleen voor opdrachten met een voorbeeld.'); regels.push(JSON.stringify({ custom_id: naam, method: 'POST', url: '/v1/images/edits', body })); }
  const f = new FormData(); f.append('purpose', 'batch'); f.append('file', new Blob([regels.join('\n')], { type: 'application/jsonl' }), 'batch.jsonl');
  const bestand = JSON.parse(await api('files', { method: 'POST', body: f }));
  const b = JSON.parse(await api('batches', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input_file_id: bestand.id, endpoint: '/v1/images/edits', completion_window: '24h' }) }));
  await writeFile(BATCHBESTAND, JSON.stringify({ id: b.id, namen, model: MODEL, gestart: new Date().toISOString() }, null, 2));
  console.log(`Batch gestart met ${namen.length} opdrachten`);
}
/** Wacht tot de batch klaar is (hoogstens `minuten`) en bewaart de beelden. Niet klaar: later opnieuw met BATCH=haal. */
async function haalBatch(minuten) {
  const { id } = JSON.parse(await readFile(BATCHBESTAND, 'utf8')), einde = Date.now() + minuten * 60000;
  let b;
  for (;;) {
    b = JSON.parse(await api(`batches/${id}`)); console.log(`Batch: ${b.status}, ${JSON.stringify(b.request_counts || {})}`);
    if (['completed', 'failed', 'expired', 'cancelled'].includes(b.status) || Date.now() > einde) break;
    await new Promise((ok) => setTimeout(ok, 20000));
  }
  if (b.errors) console.error(JSON.stringify(b.errors).slice(0, 1200));
  if (b.error_file_id) console.error((await api(`files/${b.error_file_id}/content`)).slice(0, 2000));
  if (!['completed', 'expired'].includes(b.status)) { if (b.status === 'failed') process.exitCode = 1; return; }
  if (!b.output_file_id) { process.exitCode = 1; return; }
  for (const regel of (await api(`files/${b.output_file_id}/content`)).split('\n').filter(Boolean)) {
    const r = JSON.parse(regel);
    if (r.response?.status_code === 200) await bewaar(r.custom_id, r.response.body, { batch: true });
    else { process.exitCode = 1; console.error(`${r.custom_id}: ${JSON.stringify(r.error || r.response?.body).slice(0, 600)}`); }
  }
  await rm(BATCHBESTAND);
}

await mkdir(MAP, { recursive: true });
const gevraagd = (process.env.OPDRACHT || 'alles').split(',').map((s) => s.trim()).filter(Boolean);
const lijst = gevraagd.includes('alles') ? ['held', 'delen', 'wereld', 'bomen', 'grond', 'dingen'] : gevraagd;
const BATCH = process.env.BATCH || 'nee';
if (BATCH !== 'nee') {
  try { if (BATCH === 'start') { if (await bestaat(BATCHBESTAND)) throw new Error('Er loopt nog een batch: haal die eerst op.'); await startBatch(lijst); } await haalBatch(20); } catch (e) { console.error(String(e.message || e)); process.exitCode = 1; }
  process.exit();
}
let fouten = 0;
for (const naam of lijst) {
  try { await maak(naam); } catch (e) { fouten++; console.error(String(e.message || e)); if (naam === 'held') break; }
}
process.exit(fouten ? 1 : 0);
