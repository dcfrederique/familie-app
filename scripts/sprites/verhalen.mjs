// Opdrachten voor de geschilderde prenten bij de verhalen (docs/prenten.md). Per blad hoogstens negen scènes: zo blijven de figuren
// in één verhaal gelijk en kost een prent een halve cent. scripts/sprites/verhalen-snijden.py knipt de bladen los.
import { SCENES } from './verhalenScenes.mjs';

const STIJL = 'Warm hand-painted picture-book illustration for young children, exactly the painting style of the reference image: coloured-pencil and gouache texture, ' +
  'soft golden light, rich autumn and winter colours, rosy cheeks, big expressive dark eyes, cosy detailed old Flemish town and homes.';

/** Wie meespeelt, altijd hetzelfde beschreven. */
const WIE = {
  noor: 'NOOR: girl of 7 with shoulder-length dark brown curls, warm light-brown skin, mustard-yellow knitted sweater (outdoors a mustard coat and plum scarf)',
  daan: 'DAAN: boy of 8 with tousled chestnut-brown hair, freckles, navy-blue knitted sweater (outdoors a navy coat and grey scarf)',
  opa: 'OPA: kind old man, bald on top with white hair and white beard, round glasses, cream sweater and green knitted vest (outdoors a brown coat and flat cap)',
  tijs: 'TIJS: small scruffy beige terrier dog with a red collar',
  buurvrouw: 'NEIGHBOUR: cheerful old lady with grey curly hair, round glasses and a plum shawl (outdoors a green coat)',
  mama: 'MAMA: young mother with dark curly hair in a bun and a rust-red cardigan',
  bakker: 'BAKER: big friendly man with a brown beard, white baker\'s hat and blue apron',
  sint: 'SINT: Saint Nicholas, a kind old man with a long white beard, red mitre and red cloak over a white robe, golden staff',
  paard: 'HORSE: gentle white-grey horse with a red bridle',
  jules: 'JULES: boy with bright red hair and a dark green coat',
  fien: 'FIEN: small girl of 5 with blond braids and a thin pink coat',
  pip: 'PIP: a small fluffy grey-blue baby penguin with white belly and orange beak and feet, no clothes unless stated',
  mo: 'MO: a small grey mouse boy with big pink ears, as tall as Pip, no clothes unless stated',
  pipmama: 'MAMA PENGUIN: adult black-and-white penguin with a lilac knitted scarf',
  piopa: 'GRANDPA PENGUIN: old penguin with a white tufty beard and round glasses',
  pioma: 'GRANDMA PENGUIN: old penguin with round glasses and a flowered shawl',
  koek: 'KOEK: chubby ginger tabby cat with white paws',
  juf: 'TEACHER: white rabbit with round blue glasses and a yellow cardigan',
};

export const BLADEN = Object.fromEntries(Object.entries(SCENES).map(([naam, { wie, scenes }]) => [naam, {
  voorbeeld: wie.some((w) => ['pip', 'mo'].includes(w)) ? (wie.some((w) => ['noor', 'buurvrouw'].includes(w)) ? ['pip.webp', 'kinderen.webp'] : 'pip.webp') : 'kinderen.webp', wie, scenes
}]));

export function bladPrompt({ wie, scenes }) {
  const leeg = 9 - scenes.length;
  return `${STIJL}\nThe reference images only show the painting style and what some characters look like; do not copy their scenes.\n` +
    'Paint ONE SHEET with a strict grid of 3 columns and 3 rows: nine separate landscape pictures (each 16:10), all exactly the same size, separated by straight, perfectly plain pure white gutters of about 16 pixels, also along the outer edge. ' +
    'Every picture is one complete full-bleed scene from a story, fills its cell to the edge, and nothing crosses a gutter. Keep the important faces and objects well inside each picture.\n' +
    `Characters, identical in every picture they appear in:\n${wie.map((w) => `- ${WIE[w]}`).join('\n')}\n` +
    'Draw only the characters named in a picture, each one exactly once. No words, letters, captions, page numbers or speech bubbles, unless a picture asks for a sign.\n' +
    'Pictures in reading order, left to right, top to bottom:\n' +
    scenes.map((s, i) => `${i + 1}) ${s}`).join('\n') +
    (leeg ? `\n${Array.from({ length: leeg }, (_, i) => `${scenes.length + i + 1}) an empty plain light-grey rectangle`).join('\n')}` : '');
}
