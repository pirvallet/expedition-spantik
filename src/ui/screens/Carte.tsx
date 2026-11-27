import { useMemo, useState } from 'react';
import { R } from '../../engine/regles';
import { dateCourte } from '../../engine/dates';
import { etatCarte, limiteFraicheur, type EtatCol } from '../../engine/carte';
import { useJeu } from '../jeu';
import { Entete } from '../components/Entete';

const nombre = (s: string) => (s.trim() === '' ? undefined : Math.max(0, Number(s.replace(',', '.')) || 0));
const dateLisible = (d: string) => `${dateCourte(d)} ${d.slice(0, 4)}`;

function FormulaireCol({ col, fermer }: { col: EtatCol; fermer: (msg: string) => void }) {
  const { ajouter, aujourdhui } = useJeu();
  const [date, setDate] = useState(aujourdhui);
  const [km, setKm] = useState('');
  const [dp, setDp] = useState('');
  const [sac, setSac] = useState('');
  const [duree, setDuree] = useState('');
  const [note, setNote] = useState('');
  const valider = async () => {
    const valeurs: Record<string, string | number> = {};
    const v = { km: nombre(km), denivele: nombre(dp), sac: nombre(sac), dureeMin: nombre(duree) };
    for (const [k, x] of Object.entries(v)) if (x !== undefined) valeurs[k] = x;
    if (note.trim()) valeurs.note = note.trim();
    await ajouter({ type: 'col', etape: col.etape, valeurs }, date > aujourdhui ? aujourdhui : date);
    fermer('');
  };
  return (
    <div className="formulaire-col">
      <p className="mute" style={{ margin: 0 }}>Toutes les valeurs sont facultatives : elles servent de souvenir et de point de comparaison.</p>
      <div className="grid2">
        <label className="f pleine">Date du test<input type="date" value={date} max={aujourdhui} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="f">Durée (min)<input inputMode="numeric" value={duree} onChange={(e) => setDuree(e.target.value)} /></label>
        <label className="f">Distance (km)<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} /></label>
        <label className="f">Dénivelé positif (m)<input inputMode="numeric" value={dp} onChange={(e) => setDp(e.target.value)} /></label>
        <label className="f">Poids du sac (kg)<input inputMode="decimal" value={sac} onChange={(e) => setSac(e.target.value)} /></label>
      </div>
      <label className="f">Note (lieu, sensations…)<input type="text" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn pri" onClick={valider}>Valider le test</button>
        <button className="btn ghost" onClick={() => fermer('')}>Annuler</button>
      </div>
    </div>
  );
}

function BlocCol({ col, ouvert, ouvrir }: { col: EtatCol; ouvert: boolean; ouvrir: (o: boolean) => void }) {
  const { supprimer } = useJeu();
  const v = col.validation;
  const valeurs = v
    ? [
        v.valeurs.km !== undefined && `${v.valeurs.km} km`,
        v.valeurs.denivele !== undefined && `${v.valeurs.denivele} m D+`,
        v.valeurs.sac !== undefined && `sac ${v.valeurs.sac} kg`,
        v.valeurs.dureeMin !== undefined && `${v.valeurs.dureeMin} min`,
        v.valeurs.note,
      ].filter(Boolean).join(' · ')
    : '';
  return (
    <div className={'col-bloc' + (col.valide ? ' franchi' : '')}>
      <div className="row sp">
        <b>Col : test obligatoire{col.frais ? ' (frais)' : ''}</b>
        <span className={'tag' + (col.valide ? ' tag-ok' : '')}>{col.valide ? 'Franchi' : col.perime ? 'Périmé' : 'À valider'}</span>
      </div>
      <ul className="points">{col.test.map((t) => <li key={t}>{t}</li>)}</ul>
      {col.frais && !col.valide && <p className="mute" style={{ margin: '4px 0 0' }}>Test frais : il doit dater du {dateLisible(limiteFraicheur())} ou après.</p>}
      {col.valide && col.depuis && <p className="mute" style={{ margin: '4px 0 0' }}>Validé le {dateLisible(col.depuis)}{valeurs ? ` · ${valeurs}` : ''}</p>}
      {!col.valide && col.raison && <p className="note">Pas encore accepté : {col.raison}.</p>}
      {ouvert ? (
        <FormulaireCol col={col} fermer={() => ouvrir(false)} />
      ) : (
        <div className="row" style={{ marginTop: 8 }}>
          <button className={'btn' + (col.valide ? ' ghost' : '')} onClick={() => ouvrir(true)}>
            {col.valide ? 'Enregistrer une nouvelle tentative' : 'J’ai réussi ce test'}
          </button>
          {v && <button className="btn-lien" onClick={() => supprimer(v.entree)}>Annuler la dernière saisie</button>}
        </div>
      )}
    </div>
  );
}

export function Carte() {
  const { etat } = useJeu();
  const c = useMemo(() => etatCarte(etat), [etat]);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const etapes = R.etapesCarte;
  const total = etapes[etapes.length - 1].jour;
  const diff = Math.round(c.position - c.attendu);
  const suivante = etapes[c.etape + 1];
  const colDe = (nom: string) => c.cols.find((x) => x.etape === nom);
  const pct = Math.round((c.pret.valides / c.pret.total) * 100);

  return (
    <>
      <Entete />
      <section className="card hero">
        <div className="mute">Jour d'expédition</div>
        <div className="big">{Math.floor(c.position)} <span style={{ fontSize: 20 }}>sur {total}</span></div>
        <p style={{ margin: '6px 0 0' }}>
          Tu es à <b>{etapes[Math.max(0, c.etape)].nom}</b>
          {suivante && <> · prochaine étape : <b>{suivante.nom}</b></>}
        </p>
        <p className="mute" style={{ margin: '4px 0 0' }}>
          {c.auPiedDuCol ? `Ton volume t'aurait déjà porté au jour ${Math.floor(c.volume)} : il ne manque que le test.` : diff > 0 ? <span className="good">{diff} j d'avance sur le programme</span> : diff < 0 ? <span className="warn">{-diff} j de bivouac : rien de grave, l'expédition attend</span> : 'Pile à l’heure'}
        </p>
        {c.auPiedDuCol && (
          <div className="note alerte-col">
            <b>Au pied du col : test à valider.</b> Ton volume d'entraînement t'a amené jusqu'à {c.auPiedDuCol.etape}. Seul le test permet de passer.
            <div><button className="btn pri" style={{ marginTop: 8 }} onClick={() => { setOuvert(c.auPiedDuCol!.etape); document.getElementById('col-' + c.auPiedDuCol!.jour)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>Voir le test</button></div>
          </div>
        )}
      </section>

      <section className="card">
        <div className="row sp">
          <h3>Prêt pour le Spantik</h3>
          <span className="tag">{c.pret.valides}/{c.pret.total} tests</span>
        </div>
        <div className="barre"><i style={{ width: `${pct}%` }} /></div>
        <p className="mute" style={{ margin: '6px 0 0' }}>
          La part des tests de capacité validés et encore frais. Le volume fait marcher, les tests font franchir les cols.
        </p>
      </section>

      <section className="card">
        <h3>Itinéraire</h3>
        <div className="route">
          <div className="fill" style={{ height: `calc(${Math.min(100, (Math.max(0, c.etape) / (etapes.length - 1)) * 100)}% - 16px)` }} />
          {etapes.map((e, i) => {
            const col = colDe(e.nom);
            const atteint = i <= c.etape;
            return (
              <div key={e.nom} id={'col-' + e.jour} className={'stop' + (atteint ? ' ok' : '') + (i === c.etape ? ' here' : '')}>
                <b>{e.nom}</b>
                <div className="mute">
                  Jour {e.jour}
                  {i === etapes.length - 1 ? ' · juin 2028' : ''}
                  {i === c.etape ? ' · tu es ici' : ''}
                </div>
                {col && <BlocCol col={col} ouvert={ouvert === col.etape} ouvrir={(o) => setOuvert(o ? col.etape : null)} />}
              </div>
            );
          }).reverse()}
        </div>
      </section>
    </>
  );
}
