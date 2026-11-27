// Le lien entre l'écran, le stockage et le moteur. Les écrans ne lisent que l'état
// recalculé, et n'écrivent que des entrées de journal.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { creerEntree, type Entree, type NouvelleEntree } from '../engine/journal';
import { rejouer, type Etat } from '../engine/moteur';
import { dateLocale } from '../engine/dates';
import { R } from '../engine/regles';
import { simuler, type Profil } from '../engine/simulation';
import {
  NOM_BASE_RECETTE, NOM_BASE_REELLE, demanderStockagePersistant, ecrireReglage, ouvrir, type Base,
} from '../data/base';

export type Mode = 'reel' | 'recette';
const CLE_MODE = 'expedition-spantik-mode';

interface Jeu {
  mode: Mode;
  db: Base;
  journal: Entree[];
  aujourdhui: string;
  etat: Etat;
  reglages: Record<string, unknown>;
  alerte?: string;
  ajouter: (c: NouvelleEntree, date?: string) => Promise<Entree>;
  supprimer: (id: string) => Promise<void>;
  recharger: () => Promise<void>;
  reglage: (cle: string, valeur: unknown) => Promise<void>;
  changerMode: (m: Mode) => void;
  recette: {
    avancer: (jours: number) => Promise<void>;
    simuler: (profil: Profil, jours: number) => Promise<void>;
    vider: () => Promise<void>;
    copierMesDonnees: () => Promise<void>;
  };
}

const Contexte = createContext<Jeu | null>(null);

export function useJeu(): Jeu {
  const j = useContext(Contexte);
  if (!j) throw new Error('useJeu hors du fournisseur');
  return j;
}

function lireMode(): Mode {
  try {
    return localStorage.getItem(CLE_MODE) === 'recette' ? 'recette' : 'reel';
  } catch {
    return 'reel';
  }
}

export function FournisseurJeu({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(lireMode);
  const [db, setDb] = useState<Base | null>(null);
  const [alerte, setAlerte] = useState<string>();
  const [erreur, setErreur] = useState<string>();
  const [journal, setJournal] = useState<Entree[]>([]);
  const [reglages, setReglages] = useState<Record<string, unknown>>({});
  const [dateReelle, setDateReelle] = useState(dateLocale());

  const charger = useCallback(async (b: Base) => {
    const [j, r] = await Promise.all([b.journal.toArray(), b.reglages.toArray()]);
    setJournal(j);
    setReglages(Object.fromEntries(r.map((x) => [x.cle, x.valeur])));
  }, []);

  useEffect(() => {
    let annule = false;
    setDb(null);
    ouvrir(mode === 'recette' ? NOM_BASE_RECETTE : NOM_BASE_REELLE)
      .then(async (o) => {
        if (annule) return;
        await charger(o.db);
        setAlerte(o.alerte);
        setDb(o.db);
        if (mode === 'reel') demanderStockagePersistant();
      })
      .catch((e) => setErreur(String(e?.message ?? e)));
    return () => {
      annule = true;
    };
  }, [mode, charger]);

  // la date change à minuit, ou quand on rouvre l'appli le lendemain
  useEffect(() => {
    const maj = () => setDateReelle(dateLocale());
    const t = setInterval(maj, 60_000);
    document.addEventListener('visibilitychange', maj);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', maj);
    };
  }, []);

  const aujourdhui = mode === 'recette' ? ((reglages.dateRecette as string) ?? R.premiereSeance) : dateReelle;
  const etat = useMemo(() => rejouer(journal, aujourdhui), [journal, aujourdhui]);

  const valeur = useMemo<Jeu | null>(() => {
    if (!db) return null;
    const reglage = async (cle: string, v: unknown) => {
      await ecrireReglage(db, cle, v);
      setReglages((r) => ({ ...r, [cle]: v }));
    };
    return {
      mode, db, journal, aujourdhui, etat, reglages, alerte,
      ajouter: async (c, date = aujourdhui) => {
        const e = creerEntree(date, c);
        await db.journal.put(e);
        setJournal((j) => [...j, e]);
        return e;
      },
      supprimer: async (id) => {
        await db.journal.delete(id);
        setJournal((j) => j.filter((e) => e.id !== id));
      },
      recharger: () => charger(db),
      reglage,
      changerMode: (m) => {
        try {
          localStorage.setItem(CLE_MODE, m);
        } catch {
          /* rien */
        }
        setMode(m);
      },
      recette: {
        avancer: (n) => reglage('dateRecette', new Date(Date.parse(aujourdhui + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)),
        simuler: async (profil, jours) => {
          const p = { journal: [...journal], etat: rejouer(journal, aujourdhui) };
          const avant = p.journal.length;
          simuler(p, profil, jours);
          await db.journal.bulkPut(p.journal.slice(avant));
          setJournal(p.journal);
          await reglage('dateRecette', p.etat.aujourdhui);
        },
        vider: async () => {
          await db.journal.clear();
          setJournal([]);
          await reglage('dateRecette', R.premiereSeance);
        },
        copierMesDonnees: async () => {
          const o = await ouvrir(NOM_BASE_REELLE);
          const j = await o.db.journal.toArray();
          o.db.close();
          await db.journal.clear();
          await db.journal.bulkPut(j);
          setJournal(j);
          await reglage('dateRecette', dateLocale());
        },
      },
    };
  }, [db, mode, journal, aujourdhui, etat, reglages, alerte, charger]);

  if (erreur)
    return (
      <div className="card" role="alert">
        <h3>Impossible d'ouvrir les données</h3>
        <p className="mute">{erreur}</p>
        <p className="mute">Tes données ne sont pas effacées. Ferme l'appli et rouvre-la ; si le problème persiste, signale ce message.</p>
      </div>
    );
  if (!valeur) return <p className="mute" style={{ padding: 20 }}>Chargement…</p>;
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}
