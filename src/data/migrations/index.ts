// Migrations du format des données. Règle absolue : aucune mise à jour ne doit faire
// perdre l'avancement. Chaque changement de structure ajoute ici une migration
// (de N vers N+1) ET un jeu de données réaliste de la version N dans ./jeux/,
// avec un test qui vérifie que tout est repris intact.
import type { Entree } from '../../engine/journal';

/** Version actuelle du format des données. */
export const VERSION_SCHEMA = 1;

export interface Donnees {
  app: 'expedition-spantik';
  schema: number;
  exporteLe?: string;
  journal: Entree[];
  reglages: Record<string, unknown>;
}

export interface Migration {
  de: number;
  vers: number;
  description: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  migrer: (d: any) => any;
}

/**
 * Liste des migrations, dans l'ordre. La version 1 est la première : il n'y en a
 * pas encore. Exemple pour la suivante :
 *   { de: 1, vers: 2, description: '…', migrer: (d) => ({ ...d, journal: d.journal.map(…) }) }
 */
export const MIGRATIONS: Migration[] = [];

const TYPES_CONNUS = new Set([
  'seance', 'libre', 'pasAujourdhui', 'repos', 'escalade', 'meteo', 'blessure', 'voyage',
  'ajustementNiveau', 'col', 'boss', 'modificateur',
]);

export class ErreurDonnees extends Error {}

/** Vérifie que les données ont la forme attendue par la version actuelle. */
export function valider(d: Donnees): Donnees {
  if (!d || d.app !== 'expedition-spantik') throw new ErreurDonnees("Ce fichier n'est pas une sauvegarde d'Expédition Spantik");
  if (!Array.isArray(d.journal)) throw new ErreurDonnees('Journal absent ou illisible');
  for (const e of d.journal) {
    if (!e || typeof e.id !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || typeof e.seq !== 'number')
      throw new ErreurDonnees('Entrée de journal mal formée');
    if (!TYPES_CONNUS.has(e.type)) throw new ErreurDonnees(`Type d'entrée inconnu : ${e.type}`);
  }
  return d;
}

/** Convertit des données de n'importe quelle version précédente vers la version actuelle. */
export function migrer(brut: unknown, migrations = MIGRATIONS, cible = VERSION_SCHEMA): Donnees {
  // copie profonde : on ne modifie jamais l'original (il sert de sauvegarde)
  let d = JSON.parse(JSON.stringify(brut));
  if (!d || d.app !== 'expedition-spantik') throw new ErreurDonnees("Ce fichier n'est pas une sauvegarde d'Expédition Spantik");
  if (typeof d.schema !== 'number') throw new ErreurDonnees('Version des données inconnue');
  if (d.schema > cible)
    throw new ErreurDonnees(`Ces données viennent d'une version plus récente de l'appli (format ${d.schema}). Mets l'appli à jour.`);
  while (d.schema < cible) {
    const m = migrations.find((x) => x.de === d.schema);
    if (!m) throw new ErreurDonnees(`Aucune migration depuis le format ${d.schema}`);
    d = m.migrer(d);
    d.schema = m.vers;
  }
  d.reglages ??= {};
  return valider(d);
}
