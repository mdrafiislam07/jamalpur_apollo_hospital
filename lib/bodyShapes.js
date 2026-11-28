// Body map er shorir (SVG, viewBox 420 wide). Bam dik (viewer er) ta likha, dan dik mirror kore toiri.
// Region gulo alada alada shape, jate click korle oi ongsho highlight hoy.

// x -> 420 - x (shudhu absolute M/L/C/Q/Z path er jonno)
const mir = (d) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${420 - x} ${y}`);

// Shorir er upor er sada muscle line (bam dik). TORSO = buk/pet/pelvis, LEGS = pa
const TORSO_LINES = [
  'M200 92 L207 120', 'M190 108 C178 114 168 120 160 127',                       // neck / trapezius
  'M208 126 C196 124 178 126 162 133',                                            // clavicle
  'M210 126 L210 268',                                                            // sternum / linea alba
  'M164 152 C178 178 198 190 210 186', 'M170 140 C186 147 200 151 209 150',       // pec
  'M168 186 C172 190 178 192 184 192', 'M166 198 C170 202 177 204 183 204', 'M166 210 C170 214 177 216 183 216', // ribs
  'M196 190 C192 212 192 242 198 264',                                            // rectus border
  'M210 202 C204 204 198 204 196 203', 'M210 220 C204 222 198 222 195 221', 'M210 238 C204 240 198 240 195 239', // abs
  'M176 194 C176 216 178 240 186 262',                                            // oblique
  'M184 262 C192 286 202 310 210 336', 'M172 266 C184 274 198 284 207 296'        // pelvic V
];
const LEG_LINES = [
  'M176 296 C172 336 172 380 178 424', 'M188 298 C190 340 192 384 192 424',       // quads
  'M170 424 C180 432 192 432 198 424',                                            // knee
  'M172 440 C168 470 170 504 177 544', 'M190 440 C192 470 190 504 186 544', 'M182 436 C182 470 183 506 182 544', // calf / shin
  'M174 564 C182 568 190 568 196 564'                                             // foot
];
// Haat er muscle line (haat er sathe sorbe)
const ARM_LINES = [
  'M146 140 C140 152 138 166 140 180',                                            // deltoid
  'M132 188 C136 204 134 220 128 234', 'M142 196 C140 214 134 232 130 244',       // biceps
  'M122 246 C120 266 112 286 104 304', 'M126 252 C126 270 120 288 114 306'        // forearm
];

export function buildBody(female) {
  const f = !!female;
  const sx = f ? 166 : 158, cw = f ? 168 : 160, wx = f ? 180 : 170, hx = f ? 159 : 164, tx = f ? 168 : 170;
  const tl = f ? 'translate(8 0)' : undefined;
  const tr = f ? 'translate(-8 0)' : undefined;
  const sh = (d, t) => ({ d, t });
  const both = (d) => [sh(d), sh(mir(d))];

  const head = 'M210 26 C226 26 236 40 236 58 C236 72 229 86 220 93 C216 96 204 96 200 93 C191 86 184 72 184 58 C184 40 194 26 210 26 Z';
  const ear = 'M185 52 C178 52 177 68 185 70 Z';
  const neckL = `M210 88 L200 90 L199 104 C186 108 172 112 ${sx} 121 L${sx + 2} 131 C${sx + 18} 125 190 123 210 123 Z`;
  const chestL = `M210 123 C196 123 178 125 ${cw - 2} 131 C${cw - 4} 148 ${cw - 2} 166 ${cw + 2} 182 C178 192 198 192 210 189 Z`;
  const absL = `M210 187 C198 192 178 192 ${cw + 2} 183 C${cw} 204 ${wx - 4} 230 ${wx} 252 C${wx + 2} 260 ${wx + 8} 266 ${wx + 16} 268 L210 270 Z`;
  const pelvisL = `M210 262 L${wx} 252 C${wx - 4} 268 ${hx} 284 ${hx + 2} 302 C${hx + 14} 318 198 328 210 344 Z`;
  const armL = 'M160 130 C146 128 132 134 126 150 C120 170 120 200 116 226 C112 252 106 276 100 298 C96 310 92 322 94 332 C98 338 106 336 110 328 C112 322 114 312 118 300 C124 280 130 256 136 236 C142 216 146 196 150 180 C154 168 158 160 160 156 Z';
  const thighL = `M${tx} 284 C${tx - 12} 310 ${tx - 14} 348 ${tx - 11} 390 C${tx - 10} 406 ${tx - 6} 420 ${tx} 430 L198 430 C202 406 204 376 204 350 C204 328 200 308 196 296 C186 292 178 290 ${tx} 284 Z`;
  const calfL = 'M168 428 C162 450 162 484 167 510 C169 524 172 538 174 550 L192 550 C194 536 196 522 198 506 C202 482 202 452 198 428 Z';
  const footL = 'M172 548 L194 548 C196 560 198 570 197 578 C190 586 174 586 164 581 C163 574 168 562 172 548 Z';

  const regions = {
    head: [sh(head), sh(ear), sh(mir(ear))],
    neck: both(neckL),
    chest: both(chestL),
    abdomen: both(absL),
    pelvis: both(pelvisL),
    armL: [sh(armL, tl)], armR: [sh(mir(armL), tr)],
    thighL: [sh(thighL)], thighR: [sh(mir(thighL))],
    calfL: [sh(calfL)], calfR: [sh(mir(calfL))],
    footL: [sh(footL)], footR: [sh(mir(footL))]
  };

  // line gulo part onujayi alada (animation e haat/matha/buk nijer line soho nore)
  const lines = {
    head: [],
    torso: TORSO_LINES.flatMap((d) => [sh(d), sh(mir(d))]),
    legs: LEG_LINES.flatMap((d) => [sh(d), sh(mir(d))]),
    armL: ARM_LINES.map((d) => sh(d, tl)),
    armR: ARM_LINES.map((d) => sh(mir(d), tr))
  };

  return { regions, lines };
}