// Le journal : la seule chose enregistrée sur l'appareil. Tout le reste (points,
// niveaux, jauge, carte) est recalculé à partir de lui.
import type { Ressenti } from './regles';

interface Base {
  /** identifiant unique */
  id: string;
  /** jour concerné, AAAA-MM-JJ */
  date: string;
  /** ordre de saisie (millisecondes) pour départager deux entrées du même jour */
  seq: number;
}

export type Entree = Base &
  (
    | {
        type: 'seance';
        min: number;
        km?: number;
        dp?: number;
        sac?: number;
        ressenti: Ressenti;
        coches: string[];
        adaptee: boolean;
        /** gêne du jour, de 0 à 10 */
        gene?: number;
      }
    | {
        type: 'libre';
        activite: string;
        /** durée totale */
        min: number;
        jours: number;
        km?: number;
        dp?: number;
        sac?: number;
        ressenti: Ressenti;
        remplace: boolean;
      }
    | { type: 'pasAujourdhui' }
    | { type: 'repos' }
    | { type: 'escalade' }
    | { type: 'meteo'; sommeil: number; energie: number; gene: number; soiree: boolean }
    | { type: 'blessure'; zone: string }
    | { type: 'voyage'; actif: boolean }
    | { type: 'ajustementNiveau'; famille: string; delta: number }
    | { type: 'col'; etape: string; valeurs: Record<string, string | number> }
    | { type: 'boss'; valeurs: Record<string, number> }
    | { type: 'modificateur'; semaine: number; modif: string }
  );

export type TypeEntree = Entree['type'];

type SansBase<T> = T extends Base ? Omit<T, keyof Base> : never;
export type NouvelleEntree = SansBase<Entree>;

let dernierSeq = 0;
/** Crée une entrée datée, avec un identifiant et un ordre strictement croissant. */
export function creerEntree(date: string, contenu: NouvelleEntree, maintenant = Date.now()): Entree {
  dernierSeq = Math.max(dernierSeq + 1, maintenant);
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${dernierSeq}-${Math.random().toString(36).slice(2)}`;
  return { ...contenu, id, date, seq: dernierSeq } as Entree;
}

export const trierJournal = (j: Entree[]) =>
  [...j].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.seq - b.seq));
