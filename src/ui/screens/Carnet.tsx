import { useMemo } from 'react';
import { carnet } from '../../engine/carnet';
import { useJeu } from '../jeu';
import { Entete } from '../components/Entete';

const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');

export function Carnet() {
  const { journal, aujourdhui } = useJeu();
  const pages = useMemo(() => carnet(journal, aujourdhui).reverse(), [journal, aujourdhui]);
  return (
    <>
      <Entete />
      <section className="card hero">
        <div className="mute">Carnet d'expédition</div>
        <div className="big">{pages.length ? `${pages.filter((p) => p.termine).length} page${pages.filter((p) => p.termine).length > 1 ? 's' : ''}` : 'Page blanche'}</div>
        <p className="mute" style={{ margin: '6px 0 0' }}>
          Chaque chapitre a sa page, écrite à partir de tes chiffres. Celle du chapitre en cours se remplit au fil des semaines.
        </p>
      </section>
      {pages.length === 0 && (
        <section className="card"><p className="mute" style={{ margin: 0 }}>Le carnet s'ouvrira au départ de l'expédition.</p></section>
      )}
      {pages.map((p) => {
        return (
          <section className={'card page-carnet' + (p.termine ? '' : ' en-cours')} key={p.chapitre.id}>
            <div className="row sp">
              <h3>Chapitre {p.chapitre.id} · {p.chapitre.name}</h3>
              <span className="tag">{p.termine ? 'Terminé' : 'En cours'}</span>
            </div>
            {p.texte.map((t) => <p key={t} style={{ margin: '8px 0 0' }}>{t}</p>)}
            <div className="chiffres">
              <div><b>{p.seances + p.horsProgramme}</b><span>séances</span></div>
              <div><b>{Math.round(p.minutes / 60)} h</b><span>d'effort</span></div>
              <div><b>{nf(p.km)}</b><span>km</span></div>
              <div><b>{nf(p.denivele)}</b><span>m D+</span></div>
              <div><b>+{nf(p.points)}</b><span>points</span></div>
              <div><b>{p.niveauxMaitrises}</b><span>niveaux</span></div>
            </div>
          </section>
        );
      })}
    </>
  );
}
