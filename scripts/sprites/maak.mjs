// Maakt de tekeningen voor het nieuwe Springland met de OpenAI-beeld-API.
// Draait in GitHub Actions (workflow "Sprites maken"), met de sleutel als secret OPENAI_API_KEY.
// De sleutel staat nooit in de code. Uitvoer: prototypes/springland-sprites/bron/<opdracht>.png
//
// Omgeving:
//   OPDRACHT  alles | held | delen | poses | wereld | bomen | grond | dingen | level (komma's mogen: "held,poses")
//   MODEL     standaard gpt-image-2.6-sunburst (fijn detail); gpt-image-2.6-flare is sneller
//   HELD      bestandsnaam van het hoofdpersonage dat als voorbeeld dient (standaard held.png)
//   EXTRA     extra zin die achter elke opdracht komt (om bij te sturen)
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';

const SLEUTEL = process.env.OPENAI_API_KEY;
if (!SLEUTEL) { console.error('Geen OPENAI_API_KEY gevonden. Zet hem als repository secret.'); process.exit(1); }
const MODEL = process.env.MODEL || 'gpt-image-2.6-sunburst';
const MAP = 'prototypes/springland-sprites/bron';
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
  }
};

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

async function maak(naam) {
  const o = OPDRACHTEN[naam];
  if (!o) throw new Error(`Onbekende opdracht: ${naam}`);
  const prompt = EXTRA ? `${o.prompt}\n${EXTRA}` : o.prompt;
  const lichaam = { model: MODEL, prompt, size: o.size, quality: 'high', background: o.background, output_format: 'png', n: 1 };
  let antwoord;
  if (o.soort === 'bewerk') {
    const voorbeeld = join(MAP, HELD);
    if (!(await bestaat(voorbeeld))) throw new Error(`${naam} heeft ${voorbeeld} nodig: draai eerst "held".`);
    const b64 = (await readFile(voorbeeld)).toString('base64');
    antwoord = await vraag('edits', { ...lichaam, images: [{ image_url: `data:image/png;base64,${b64}` }] });
  } else {
    antwoord = await vraag('generations', lichaam);
  }
  const beeld = antwoord.data?.[0]?.b64_json;
  if (!beeld) throw new Error(`${naam}: geen beeld in het antwoord`);
  // Bewaar ook een genummerde kopie, zodat een nieuwe ronde de vorige niet wist.
  let nr = 1; while (await bestaat(join(MAP, `${naam}-${nr}.png`))) nr++;
  await writeFile(join(MAP, `${naam}-${nr}.png`), Buffer.from(beeld, 'base64'));
  await writeFile(join(MAP, `${naam}.png`), Buffer.from(beeld, 'base64'));
  await writeFile(join(MAP, `${naam}-${nr}.json`), JSON.stringify({ model: MODEL, size: o.size, prompt, verbruik: antwoord.usage || null, gemaakt: new Date().toISOString() }, null, 2));
  console.log(`Klaar: ${naam}-${nr}.png, verbruik: ${JSON.stringify(antwoord.usage || 'onbekend')}`);
}

await mkdir(MAP, { recursive: true });
const gevraagd = (process.env.OPDRACHT || 'alles').split(',').map((s) => s.trim()).filter(Boolean);
const lijst = gevraagd.includes('alles') ? ['held', 'delen', 'wereld', 'bomen', 'grond', 'dingen'] : gevraagd;
let fouten = 0;
for (const naam of lijst) {
  try { await maak(naam); } catch (e) { fouten++; console.error(String(e.message || e)); if (naam === 'held') break; }
}
process.exit(fouten ? 1 : 0);
