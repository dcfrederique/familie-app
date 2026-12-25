// Maakt de tekeningen voor het nieuwe Springland met de OpenAI-beeld-API.
// Draait in GitHub Actions (workflow "Sprites maken"), met de sleutel als secret OPENAI_API_KEY.
// De sleutel staat nooit in de code. Uitvoer: prototypes/springland-sprites/bron/<opdracht>.png
//
// Omgeving:
//   OPDRACHT  alles | held | delen | poses | wereld | grond (komma's mogen: "held,poses")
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
  wereld: {
    soort: 'maak', size: '2560x1440', background: 'opaque',
    prompt: `${STIJL.replace('Original character art', 'Background art')}\nA wide background painting for one level: an enchanted forest at sunset. ` +
      'Violet and pink sky, a warm low sun glowing near the horizon, layered silhouettes of round purple trees and pine trees with soft atmospheric depth, ' +
      'a few glowing fireflies. Calm and magical, friendly for young children. No characters, no platforms, no ground in the foreground, no text.'
  },
  grond: {
    soort: 'maak', size: '2048x768', background: 'transparent',
    prompt: `${STIJL.replace('Original character art', 'Level art')}\nA ground platform piece for the same game seen exactly from the side: a thick, ` +
      'lush grass top with small pink and white flowers over rich purple-brown soil with pebbles and a few roots, straight top edge, ' +
      'horizontally seamless so it can be repeated left and right, flat cut at the bottom. Fully transparent background above the grass. No text.'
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
const lijst = gevraagd.includes('alles') ? ['held', 'delen', 'poses', 'wereld', 'grond'] : gevraagd;
let fouten = 0;
for (const naam of lijst) {
  try { await maak(naam); } catch (e) { fouten++; console.error(String(e.message || e)); if (naam === 'held') break; }
}
process.exit(fouten ? 1 : 0);
