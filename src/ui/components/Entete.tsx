import { chapitreDe, grade, semainesDansChapitre } from '../../engine/moteur';
import { dateLongue } from '../../engine/dates';
import { useJeu } from '../jeu';
import { useAller } from '../navigation';

export function Entete() {
  const { etat, aujourdhui } = useJeu();
  const aller = useAller();
  const c = chapitreDe(aujourdhui);
  const g = grade(etat);
  return (
    <header className="top">
      <div className="row sp" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <small>{c ? `Chapitre ${c.id} · ${c.name} · semaine ${semainesDansChapitre(aujourdhui, c) + 1}` : 'Préparatifs'}</small>
        <button className="engrenage" onClick={() => aller('reglages')} aria-label="Réglages : sauvegarde, récompenses, recette">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path
              fill="currentColor"
              d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"
            />
          </svg>
        </button>
      </div>
      <h1>{dateLongue(aujourdhui)}</h1>
      <div className="stats">
        <span><b>{etat.points}</b> points</span>
        <span>Grade <b>{g.grade}</b></span>
        <span><b>{g.maitrises}</b> niveaux maîtrisés</span>
      </div>
    </header>
  );
}
