// Simulations du prototype (semaine parfaite, moyenne, en surcharge), pour les tests
// et l'écran Recette. Elles produisent des entrées de journal, comme un vrai usage.
import { ajouterJours, indexJour, jourSemaine } from './dates';
import { creerEntree, type Entree, type NouvelleEntree } from './journal';
import { appliquer, etatInitial, exercicesPour, faitLe, planPour, type Etat } from './moteur';

export type Profil = 'parfait' | 'moyen' | 'surcharge';

export interface Partie {
  journal: Entree[];
  etat: Etat;
}

export function nouvellePartie(aujourdhui: string): Partie {
  return { journal: [], etat: etatInitial(aujourdhui) };
}

/** Ajoute une entrée datée d'aujourd'hui (ou d'une date donnée) et l'applique. */
export function saisir(p: Partie, contenu: NouvelleEntree, date = p.etat.aujourdhui): Entree {
  const e = creerEntree(date, contenu);
  p.journal.push(e);
  const garde = p.etat.aujourdhui;
  p.etat.aujourdhui = date;
  appliquer(p.etat, e);
  p.etat.aujourdhui = garde;
  return e;
}

export function avancer(p: Partie, jours: number) {
  p.etat.aujourdhui = ajouterJours(p.etat.aujourdhui, jours);
}

export function simuler(p: Partie, profil: Profil, jours: number) {
  let s = (indexJour(p.etat.aujourdhui) * 31 + profil.length * 977 + 11) % 2147483647;
  if (s <= 0) s += 2147483646;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < jours; i++) {
    const d = p.etat.aujourdhui;
    if (!p.etat.meteo[d]) {
      const m =
        profil === 'parfait'
          ? { sommeil: 4, energie: 4, gene: 1, soiree: false }
          : profil === 'surcharge'
            ? { sommeil: 3, energie: 4, gene: 2, soiree: false }
            : { sommeil: 2 + Math.floor(r() * 4), energie: 2 + Math.floor(r() * 4), gene: Math.floor(r() * 5), soiree: r() < 0.2 };
      saisir(p, { type: 'meteo', ...m });
    }
    const pl = planPour(d, p.etat, true);
    if (pl.kind !== 'repos' && !faitLe(p.etat, d)) {
      if (profil !== 'moyen' || r() < 0.65) {
        const ad = profil === 'moyen' && !!pl.adaptee;
        const b = ad && pl.adaptee ? pl.adaptee : pl;
        const min = profil === 'surcharge' ? Math.round(b.min * 1.6) : b.min;
        const coches =
          b.kind === 'renfo'
            ? exercicesPour(b.block, p.etat, d).liste.filter(() => profil !== 'moyen' || r() < 0.5).map((e) => e.fid)
            : [];
        saisir(p, { type: 'seance', min, ressenti: profil === 'surcharge' ? 'dur' : 'normal', coches, adaptee: ad });
      } else saisir(p, { type: 'pasAujourdhui' });
    }
    if (profil !== 'moyen' && jourSemaine(d) < 5 && jourSemaine(d) % 2 === 0)
      saisir(p, { type: 'libre', activite: 'velotaf', min: 15, jours: 1, ressenti: 'normal', remplace: false });
    avancer(p, 1);
  }
}
