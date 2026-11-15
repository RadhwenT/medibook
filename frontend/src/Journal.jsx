import { useState } from 'react'
import { useJournal, viderJournal } from './journal.js'

// Panneau des appels HTTP : méthode, URL, code de réponse, microservice cible et durée.
export default function Journal({ onFermer }) {
  const entrees = useJournal()
  const [ouverte, setOuverte] = useState(null)
  return (
    <aside className="journal" aria-label="Journal des appels à l'API">
      <header className="journal-entete">
        <h2>Appels à la Gateway</h2>
        <button className="btn btn-petit btn-sombre" onClick={viderJournal} disabled={!entrees.length}>Vider</button>
        <button className="fermer fermer-clair" onClick={onFermer} aria-label="Masquer le journal">×</button>
      </header>
      {entrees.length === 0 && <p className="journal-vide">Chaque requête envoyée par l'interface apparaîtra ici, avec sa réponse.</p>}
      <ol className="journal-liste">
        {entrees.map((e) => {
          const classe = e.status === 0 ? 'ko' : e.status < 300 ? 'ok' : e.status < 500 ? 'regle' : 'ko'
          return (
            <li key={e.id} className="appel">
              <button className="appel-ligne" aria-expanded={ouverte === e.id} onClick={() => setOuverte(ouverte === e.id ? null : e.id)}>
                <span className={`methode methode-${e.methode.toLowerCase()}`}>{e.methode}</span>
                <span className="appel-chemin">{e.chemin}</span>
                <span className={`code code-${classe}`}>{e.status || '—'}</span>
                <span className="appel-service">{e.service}<span>{e.duree} ms</span></span>
              </button>
              {ouverte === e.id && (
                <div className="appel-detail">
                  {e.corps && <><p>Corps envoyé</p><pre>{JSON.stringify(e.corps, null, 2)}</pre></>}
                  <p>Réponse</p>
                  <pre>{e.reponse === null || e.reponse === '' ? '(vide)' : typeof e.reponse === 'string' ? e.reponse : JSON.stringify(e.reponse, null, 2).slice(0, 4000)}</pre>
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
