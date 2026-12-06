// Vérifie le pas de temps de la boucle (src/pas-de-temps.js), sans navigateur :
// node scripts/test-pas-de-temps.js
// Le piège (trouvé le 06/12/2026) : la toute première image peut porter une heure PLUS ANCIENNE
// que celle notée à la fin du chargement, parce que le navigateur l'a commencée pendant qu'il
// lisait encore le jeu (mesuré : 0,6 à 1,5 s plus tôt dans Chrome sans fenêtre, quelques
// millisecondes dans une vraie fenêtre). Un pas de temps négatif fait reculer le monde : la
// physique rejoue cette seconde à l'envers, et le bateau de l'accueil part à des dizaines de
// mètres de l'eau (dans le jeu : 365 m dessous, puis un NaN, et la boucle s'arrête sur une image
// noire).
import { Vector3 } from 'three';
import { PhysiqueVoilier } from '../src/physique/voilier.js';
import { reglerAutomatiquement } from '../src/physique/regleur.js';
import { pasDeTemps, PAS_MAX } from '../src/pas-de-temps.js';

let echecs = 0;
const verifier = (condition, message) => {
  console.log(`${condition ? '  ✓' : '  ✗'} ${message}`);
  if (!condition) echecs++;
};

console.log('1. Les pas de temps');
{
  const premiere = pasDeTemps(443, null);
  verifier(premiere.dt === 0, `la première image (pas d'image d'avant) : un pas nul (${premiere.dt} s)`);
  const vieille = pasDeTemps(443, 1943);
  verifier(vieille.dt === 0 && vieille.intervalle === 0,
    `une image plus ancienne que la précédente (1,5 s) : un pas nul, jamais négatif (${vieille.dt} s)`);
  verifier(Math.abs(pasDeTemps(1016.7, 1000).dt - 0.0167) < 1e-9, 'à 60 images par seconde : 1/60 s');
  verifier(pasDeTemps(2800, 1000).dt === PAS_MAX, `une image très longue (1,8 s : les shaders) : plafonnée à ${PAS_MAX} s`);
}

console.log('2. Le bateau de l\'accueil, sur une page qui a mis du temps à se charger');
// Comme dans le jeu : il est posé avant que la houle soit calculée (une mer plate), avec 2,5 m/s
// d'erre, et la tempête est là dès la première image, puis une image toutes les 16,7 ms. Le
// chargement a fini 0,6 s ou 1,5 s après l'heure que porte la première image (les deux extrêmes
// mesurés dans Chrome sans fenêtre). Sans la correction, à 1,5 s, il part à 50 m de l'eau.
const plate = { hauteur: () => 0 };
const mer = { hauteur: (x, z) => 3 * Math.sin(x * 0.05 + z * 0.035 + 1) + 1.2 * Math.sin(z * 0.09 - x * 0.02) };
const vent = new Vector3(13, 0, -11.2); // 33 nœuds, celui de l'accueil
for (const retard of [600, 1500]) {
  const b = new PhysiqueVoilier();
  b.placer(0, 0, 40, plate);
  b.vitesse.copy(b.avant).multiplyScalar(2.5);
  let avant = 443 + retard; // l'heure notée à la fin du chargement (ms)
  let pasMin = Infinity;
  let pire = 0;
  for (let i = 0; i < 300; i++) {
    const maintenant = 443 + i * 16.7; // l'heure que porte chaque image (ms)
    const { dt } = pasDeTemps(maintenant, avant);
    avant = maintenant;
    pasMin = Math.min(pasMin, dt);
    reglerAutomatiquement(b, dt);
    b.avancer(dt, mer, vent, Math.max(2, Math.ceil(dt * 240)));
    pire = Math.max(pire, Math.abs(b.position.y - mer.hauteur(b.position.x, b.position.z)));
  }
  const cas = `chargement fini ${retard / 1000} s après la première image`;
  verifier(pasMin >= 0, `${cas} : aucun pas négatif (le plus petit : ${pasMin.toFixed(4)} s)`);
  verifier(pire < 8, `${cas} : il reste sur l'eau (au plus ${pire.toFixed(1)} m d'écart en 5 s, pour une houle de ±4 m)`);
  verifier((b.reprises ?? 0) === 0, `${cas} : la physique ne déraille pas (garde-fou déclenché ${b.reprises ?? 0} fois)`);
}

console.log(echecs ? `\n${echecs} échec(s)` : '\nTout passe.');
process.exit(echecs ? 1 : 0);
