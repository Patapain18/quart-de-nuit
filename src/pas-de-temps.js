// Le pas de temps d'une image de la boucle (s), d'après l'heure que le navigateur donne à cette
// image et celle de l'image précédente (ms, les heures de requestAnimationFrame). Plafonné à
// PAS_MAX : une image très longue (l'onglet caché, le chargement des shaders) ne fait pas sauter
// le monde. Testé par scripts/test-pas-de-temps.js.
export const PAS_MAX = 0.05;

// avant : l'heure de l'image précédente, ou null pour la toute première image (elle n'a pas
// d'image d'avant : un pas nul). Jamais négatif : la première image peut porter une heure plus
// ancienne que la fin du chargement (le navigateur l'a commencée pendant qu'il lisait encore le
// jeu, jusqu'à 1,5 s plus tôt dans Chrome sans fenêtre) ; un pas négatif faisait reculer le monde,
// et le bateau de l'accueil partait à 50 m de l'eau, jusqu'au NaN et à la scène noire.
export function pasDeTemps(maintenant, avant) {
  const intervalle = avant === null ? 0 : Math.max(0, maintenant - avant);
  return { intervalle, dt: Math.min(intervalle / 1000, PAS_MAX) };
}
