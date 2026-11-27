import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import jeuV1 from './jeux/v1.json';
import { migrer, VERSION_SCHEMA, ErreurDonnees, type Migration } from './index';
import { Base, copieAutomatique, exporter, importer, instantane, ouvrir, remplacer } from '../base';
import { grade, rejouer } from '../../engine/moteur';
import type { Entree } from '../../engine/journal';

const v1 = jeuV1.donnees as unknown as { app: 'expedition-spantik'; schema: number; journal: Entree[]; reglages: Record<string, unknown> };

function verifierIntact(journal: Entree[]) {
  const e = rejouer(journal, jeuV1.aujourdhui);
  expect(e.points).toBe(jeuV1.attendu.points);
  expect(e.niveaux).toEqual(jeuV1.attendu.niveaux);
  expect(e.logs.length).toBe(jeuV1.attendu.nbLogs);
  expect(grade(e).maitrises).toBe(jeuV1.attendu.maitrises);
}

describe('migrations', () => {
  it('les données de la version 1 sont reprises intactes', () => {
    const d = migrer(v1);
    expect(d.schema).toBe(VERSION_SCHEMA);
    expect(d.journal).toEqual(v1.journal);
    verifierIntact(d.journal);
  });

  it('une migration de test (format 1 → 2) garde tout l’historique', () => {
    const test: Migration = {
      de: 1, vers: 2, description: 'ajoute une note vide à chaque entrée',
      migrer: (d) => ({ ...d, journal: d.journal.map((e: Entree) => ({ ...e, note: '' })) }),
    };
    const d = migrer(v1, [test], 2);
    expect(d.schema).toBe(2);
    expect(d.journal).toHaveLength(v1.journal.length);
    verifierIntact(d.journal);
    expect(v1.schema).toBe(1); // l'original n'est pas modifié
  });

  it('refuse des données venues d’une version plus récente', () => {
    expect(() => migrer({ ...v1, schema: VERSION_SCHEMA + 1 })).toThrow(ErreurDonnees);
  });

  it('refuse un fichier qui n’est pas une sauvegarde', () => {
    expect(() => migrer({ bonjour: 1 })).toThrow(ErreurDonnees);
  });
});

describe('base sur l’appareil', () => {
  it('export puis import : les données reviennent identiques', async () => {
    const a = (await ouvrir('test-export-a')).db;
    await remplacer(a, migrer(v1));
    const fichier = JSON.parse(JSON.stringify(await exporter(a)));
    const b = (await ouvrir('test-export-b')).db;
    await importer(b, fichier);
    const j = await b.journal.toArray();
    expect(j).toHaveLength(v1.journal.length);
    verifierIntact(j);
  });

  it('migration à l’ouverture : copie de sécurité, puis conversion', async () => {
    const nom = 'test-ouverture-ok';
    const db = new Base(nom);
    await remplacer(db, migrer(v1));
    db.close();
    const test: Migration = { de: 1, vers: 2, description: 'test', migrer: (d) => d };
    const { db: db2, alerte } = await ouvrir(nom, [test], 2);
    expect(alerte).toBeUndefined();
    expect((await db2.reglages.get('schema'))?.valeur).toBe(2);
    expect(await db2.copies.count()).toBe(1);
    verifierIntact(await db2.journal.toArray());
  });

  it('si la migration échoue, les données d’origine sont restaurées', async () => {
    const nom = 'test-ouverture-echec';
    const db = new Base(nom);
    await remplacer(db, migrer(v1));
    db.close();
    const casse: Migration = { de: 1, vers: 2, description: 'cassée', migrer: () => { throw new Error('boum'); } };
    const { db: db2, alerte } = await ouvrir(nom, [casse], 2);
    expect(alerte).toContain('conservées');
    expect((await db2.reglages.get('schema'))?.valeur).toBe(1);
    verifierIntact(await db2.journal.toArray());
    const copie = (await db2.copies.toArray())[0];
    expect(copie.contenu.journal).toHaveLength(v1.journal.length);
  });

  it('ne garde que les copies automatiques les plus récentes', async () => {
    const { db } = await ouvrir('test-copies');
    for (let i = 0; i < 8; i++) await copieAutomatique(db, await instantane(db), 'essai ' + i);
    const copies = await db.copies.toArray();
    expect(copies).toHaveLength(5);
    expect(copies[copies.length - 1].raison).toBe('essai 7');
  });
});
