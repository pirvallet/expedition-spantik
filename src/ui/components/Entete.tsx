import { chapitreDe, grade, semainesDansChapitre } from '../../engine/moteur';
import { dateLongue } from '../../engine/dates';
import { useJeu } from '../jeu';

export function Entete() {
  const { etat, aujourdhui } = useJeu();
  const c = chapitreDe(aujourdhui);
  const g = grade(etat);
  return (
    <header className="top">
      <small>{c ? `Chapitre ${c.id} · ${c.name} · semaine ${semainesDansChapitre(aujourdhui, c) + 1}` : 'Préparatifs'}</small>
      <h1>{dateLongue(aujourdhui)}</h1>
      <div className="stats">
        <span><b>{etat.points}</b> points</span>
        <span>Grade <b>{g.grade}</b></span>
        <span><b>{g.maitrises}</b> niveaux maîtrisés</span>
      </div>
    </header>
  );
}
