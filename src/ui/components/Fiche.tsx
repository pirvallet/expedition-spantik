import { useEffect, useRef } from 'react';
import fiches from '../../config/fiches.json';
import { FAMILLE, R } from '../../engine/regles';
import { ciblePalier, palierDe, type NiveauFamille } from '../../engine/moteur';
import { Silhouette } from './Silhouette';

interface ContenuFiche {
  images?: string;
  silhouette?: string;
  points: string[];
  erreur: string;
}

const FICHES = fiches as unknown as Record<string, ContenuFiche[]>;

export function ficheDe(fid: string, niveauIndex: number): ContenuFiche | undefined {
  return FICHES[fid]?.[niveauIndex];
}

export interface FicheOuverte {
  fid: string;
  niveauIndex: number;
}

export function Fiche({ ouverte, niveaux, corpsEntier, fermer }: {
  ouverte: FicheOuverte;
  niveaux: Record<string, NiveauFamille>;
  corpsEntier: boolean;
  fermer: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const fam = FAMILLE[ouverte.fid];
  const niv = fam.niveaux[ouverte.niveauIndex];
  const c = ficheDe(ouverte.fid, ouverte.niveauIndex);
  const L = niveaux[ouverte.fid];
  const estCourant = L.niveau - 1 === ouverte.niveauIndex;
  const palier = palierDe(L.ok);
  const suivante = fam.niveaux[ouverte.niveauIndex + 1];
  const base = import.meta.env.BASE_URL;
  return (
    <dialog ref={ref} className="fiche" onClose={fermer} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="fiche-corps">
        <div className="row sp">
          <span className="mute">{fam.nom} · niveau {ouverte.niveauIndex + 1}</span>
          <button className="btn ghost" onClick={() => ref.current?.close()} aria-label="Fermer la fiche">Fermer</button>
        </div>
        <h2>{niv.nom}</h2>
        {c?.images ? (
          <div className="deux-poses">
            <figure>
              <img src={`${base}exercices/${c.images}-0.jpg`} alt={`${niv.nom}, position de départ`} loading="lazy" />
              <figcaption>Départ</figcaption>
            </figure>
            <span className="fleche" aria-hidden="true">→</span>
            <figure>
              <img src={`${base}exercices/${c.images}-1.jpg`} alt={`${niv.nom}, position d'arrivée`} loading="lazy" />
              <figcaption>Arrivée</figcaption>
            </figure>
          </div>
        ) : c?.silhouette ? (
          <Silhouette cle={c.silhouette} />
        ) : null}
        {c && (
          <>
            <h3>Points clés</h3>
            <ul className="points">{c.points.map((p) => <li key={p}>{p}</li>)}</ul>
            <p className="note"><b>Erreur fréquente :</b> {c.erreur}</p>
          </>
        )}
        <h3 style={{ marginTop: 14 }}>Cible</h3>
        {estCourant ? (
          <p>
            Palier {palier}/3 : <b>{ciblePalier(niv.cible, palier, corpsEntier)}</b>
            {palier === 3 && !niv.poidsDuCorps ? ', ou un peu plus lourd' : ''}
            <br />
            <span className="mute">{L.ok}/{R.reussitesParNiveau} réussites sur ce niveau{corpsEntier ? ' · corps entier : ' + R.paliers.seriesCorpsEntier + ' séries' : ''}</span>
          </p>
        ) : (
          <p>Cible du niveau : <b>{niv.cible}</b></p>
        )}
        {suivante && <p className="mute">Variante suivante : {suivante.nom}</p>}
        {c?.images && <p className="mute credit">Images : Free Exercise DB, domaine public.</p>}
      </div>
    </dialog>
  );
}
