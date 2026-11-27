import { useState } from 'react';
import { R } from '../../engine/regles';
import { ciblePalier, grade, palierDe, zoneLe } from '../../engine/moteur';
import { useJeu } from '../jeu';
import { Entete } from '../components/Entete';
import { Fiche, type FicheOuverte } from '../components/Fiche';

export function Arbres() {
  const { etat, aujourdhui, mode, ajouter } = useJeu();
  const [fiche, setFiche] = useState<FicheOuverte | null>(null);
  const g = grade(etat);
  const zone = zoneLe(etat, aujourdhui);
  const NEED = R.reussitesParNiveau;
  const seuils = R.grades.slice(1).map((x) => `${x.nom} à ${x.aPartirDe}`).join(', ');
  return (
    <>
      <Entete />
      <section className="card hero">
        <div className="mute">Grade</div>
        <div className="big">{g.grade}</div>
        <p className="mute" style={{ margin: '6px 0 0' }}>{g.maitrises} niveaux maîtrisés sur {g.total}. {seuils}.</p>
      </section>
      {R.familles.map((f) => {
        const L = etat.niveaux[f.id];
        const pause = !!zone && f.zoneSollicitee === zone;
        const cur = f.niveaux[L.niveau - 1];
        const fini = L.niveau === f.niveaux.length && L.ok >= NEED;
        const palier = palierDe(L.ok);
        return (
          <section className="card" key={f.id}>
            <div className="row sp">
              <h3>{f.nom}</h3>
              <span className="tag">{pause ? 'En pause' : `Niveau ${L.niveau}`}</span>
            </div>
            <div className="lv" aria-label={`Niveau ${L.niveau} sur ${f.niveaux.length}`}>
              {f.niveaux.map((_, i) => (
                <span key={i} className={i < L.niveau - 1 || (i === f.niveaux.length - 1 && fini) ? 'on' : i === L.niveau - 1 ? 'cur' : ''} />
              ))}
            </div>
            <button className="lien-ex" onClick={() => setFiche({ fid: f.id, niveauIndex: L.niveau - 1 })}>
              {cur.nom}
              <small>cible {ciblePalier(cur.cible, palier, false)} · palier {palier}/3 · {L.ok}/{NEED} réussites · voir la fiche</small>
            </button>
            {L.niveau < f.niveaux.length && <div className="mute">Ensuite : {f.niveaux[L.niveau].nom}</div>}
            <details className="variantes">
              <summary>Les {f.niveaux.length} variantes et leurs fiches</summary>
              {f.niveaux.map((n, i) => (
                <button key={n.nom} className="btn-lien" onClick={() => setFiche({ fid: f.id, niveauIndex: i })}>
                  {i + 1}. {n.nom} · {n.cible}
                </button>
              ))}
            </details>
            {mode === 'recette' && (
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn ghost" onClick={() => ajouter({ type: 'ajustementNiveau', famille: f.id, delta: -1 })}>− niveau</button>
                <button className="btn ghost" onClick={() => ajouter({ type: 'ajustementNiveau', famille: f.id, delta: 1 })}>+ niveau</button>
              </div>
            )}
          </section>
        );
      })}
      {fiche && <Fiche ouverte={fiche} niveaux={etat.niveaux} corpsEntier={false} fermer={() => setFiche(null)} />}
    </>
  );
}
