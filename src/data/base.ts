// Stockage sur l'appareil (IndexedDB, via Dexie). On n'enregistre que le journal et
// quelques réglages ; tout le reste est recalculé par le moteur.
import Dexie, { type Table } from 'dexie';
import type { Entree } from '../engine/journal';
import { R } from '../engine/regles';
import { migrer, MIGRATIONS, VERSION_SCHEMA, type Donnees, type Migration } from './migrations';

export const NOM_BASE_REELLE = 'expedition-spantik';
export const NOM_BASE_RECETTE = 'expedition-spantik-recette';

export interface Reglage {
  cle: string;
  valeur: unknown;
}

export interface Copie {
  id?: number;
  date: string;
  raison: string;
  contenu: Donnees;
}

export class Base extends Dexie {
  journal!: Table<Entree, string>;
  reglages!: Table<Reglage, string>;
  copies!: Table<Copie, number>;

  constructor(nom: string) {
    super(nom);
    // Structure IndexedDB volontairement générique et stable. Les évolutions du
    // contenu passent par les migrations de ./migrations, testées.
    this.version(1).stores({ journal: 'id, date', reglages: 'cle', copies: '++id, date' });
  }
}

export async function lireReglage<T>(db: Base, cle: string): Promise<T | undefined> {
  return (await db.reglages.get(cle))?.valeur as T | undefined;
}

export async function ecrireReglage(db: Base, cle: string, valeur: unknown) {
  await db.reglages.put({ cle, valeur });
}

/** Photographie complète des données. */
export async function instantane(db: Base, schema = VERSION_SCHEMA): Promise<Donnees> {
  const journal = await db.journal.toArray();
  const reglages = Object.fromEntries((await db.reglages.toArray()).filter((r) => r.cle !== 'schema').map((r) => [r.cle, r.valeur]));
  return { app: 'expedition-spantik', schema, journal, reglages };
}

/** Remplace tout le contenu, en une seule transaction (tout ou rien). */
export async function remplacer(db: Base, d: Donnees) {
  await db.transaction('rw', db.journal, db.reglages, async () => {
    await db.journal.clear();
    await db.reglages.clear();
    await db.journal.bulkPut(d.journal);
    await db.reglages.bulkPut(Object.entries(d.reglages).map(([cle, valeur]) => ({ cle, valeur })));
    await db.reglages.put({ cle: 'schema', valeur: d.schema });
  });
}

/** Enregistre une copie complète dans la base, en gardant les plus récentes. */
export async function copieAutomatique(db: Base, contenu: Donnees, raison: string) {
  await db.copies.add({ date: new Date().toISOString(), raison, contenu });
  const garder = R.sauvegarde.copiesAutomatiquesGardees;
  const ids = (await db.copies.orderBy('id').primaryKeys()) as number[];
  if (ids.length > garder) await db.copies.bulkDelete(ids.slice(0, ids.length - garder));
}

export interface Ouverture {
  db: Base;
  /** message à montrer si une migration a échoué (les données d'origine sont alors conservées) */
  alerte?: string;
}

/**
 * Ouvre la base et met les données au format actuel si besoin :
 * copie complète avant, conversion, et restauration de la copie en cas d'échec.
 */
export async function ouvrir(nom: string, migrations: Migration[] = MIGRATIONS, cible = VERSION_SCHEMA): Promise<Ouverture> {
  const db = new Base(nom);
  await db.open();
  const nbEntrees = await db.journal.count();
  let schema = await lireReglage<number>(db, 'schema');
  if (schema === undefined) {
    schema = nbEntrees > 0 ? 1 : cible;
    await ecrireReglage(db, 'schema', schema);
  }
  if (schema > cible)
    return { db, alerte: "Tes données viennent d'une version plus récente de l'appli. Recharge la page pour obtenir la dernière version." };
  if (schema < cible) {
    const avant = await instantane(db, schema);
    await copieAutomatique(db, avant, `Avant la mise à jour du format ${schema} vers ${cible}`);
    try {
      await remplacer(db, migrer(avant, migrations, cible));
    } catch (err) {
      await remplacer(db, avant);
      return { db, alerte: `La mise à jour des données a échoué, tes données ont été conservées telles quelles. (${(err as Error).message})` };
    }
  }
  return { db };
}

/** Importe une sauvegarde : copie de l'existant, conversion, remplacement. */
export async function importer(db: Base, brut: unknown) {
  const d = migrer(brut);
  await copieAutomatique(db, await instantane(db), 'Avant un import de sauvegarde');
  await remplacer(db, d);
  return d;
}

export async function restaurerCopie(db: Base, id: number) {
  const c = await db.copies.get(id);
  if (!c) throw new Error('Copie introuvable');
  const d = migrer(c.contenu);
  await copieAutomatique(db, await instantane(db), 'Avant la restauration d’une copie');
  await remplacer(db, d);
}

export async function exporter(db: Base): Promise<Donnees> {
  return { ...(await instantane(db)), exporteLe: new Date().toISOString() };
}

/** Demande au navigateur de ne jamais effacer les données de l'appli. */
export async function demanderStockagePersistant(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
