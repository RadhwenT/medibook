import { useEffect, useState } from 'react'
import { ToastProvider } from './ui.jsx'
import { api, API_URL } from './api.js'
import Journal from './Journal.jsx'
import Patients from './pages/Patients.jsx'
import Specialites from './pages/Specialites.jsx'
import Medecins from './pages/Medecins.jsx'
import PrendreRendezVous from './pages/PrendreRendezVous.jsx'
import RendezVous from './pages/RendezVous.jsx'
import Factures from './pages/Factures.jsx'

// Navigation regroupée par microservice : chaque écran appartient à un service.
const GROUPES = [
  { service: 'patient-service', pages: [{ chemin: 'patients', titre: 'Patients', composant: Patients }] },
  { service: 'medecin-service', pages: [
    { chemin: 'specialites', titre: 'Spécialités', composant: Specialites },
    { chemin: 'medecins', titre: 'Médecins et agendas', composant: Medecins },
  ] },
  { service: 'rendezvous-service', pages: [
    { chemin: 'prendre', titre: 'Prendre un rendez-vous', composant: PrendreRendezVous },
    { chemin: 'rendezvous', titre: 'Rendez-vous', composant: RendezVous },
  ] },
  { service: 'facturation-service', pages: [{ chemin: 'factures', titre: 'Factures', composant: Factures }] },
]
const PAGES = GROUPES.flatMap((g) => g.pages)

const hote = window.location.hostname || 'localhost'
const OUTILS = [
  ['Eureka', `http://${hote}:8761`],
  ['Config Server', `http://${hote}:8888/patient-service/docker`],
  ['Swagger patients', `http://${hote}:8081/swagger-ui.html`],
  ['Swagger médecins', `http://${hote}:8082/swagger-ui.html`],
  ['Swagger rendez-vous', `http://${hote}:8083/swagger-ui.html`],
  ['Swagger factures', `http://${hote}:8084/swagger-ui.html`],
  ['Adminer', `http://${hote}:8090`],
]

function lireRoute() {
  const [chemin, requete = ''] = window.location.hash.replace(/^#\/?/, '').split('?')
  return { chemin: chemin || 'medecins', params: new URLSearchParams(requete) }
}

function useGateway() {
  const [enLigne, setEnLigne] = useState(null)
  useEffect(() => {
    const tester = () => api.ping().then(() => setEnLigne(true)).catch(() => setEnLigne(false))
    tester()
    const t = setInterval(tester, 15000)
    return () => clearInterval(t)
  }, [])
  return enLigne
}

export default function App() {
  const [route, setRoute] = useState(lireRoute)
  const [journal, setJournal] = useState(() => window.innerWidth > 1500)
  const enLigne = useGateway()
  useEffect(() => {
    const maj = () => { setRoute(lireRoute()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', maj)
    return () => window.removeEventListener('hashchange', maj)
  }, [])
  const page = PAGES.find((p) => p.chemin === route.chemin) ?? PAGES[2]
  const Page = page.composant
  useEffect(() => { document.title = `${page.titre} – MediBook` }, [page])

  return (
    <ToastProvider>
      <div className={`app ${journal ? 'avec-journal' : ''}`}>
        <aside className="rail">
          <a href="#/medecins" className="marque"><span className="croix" aria-hidden="true" />MediBook</a>
          <nav aria-label="Navigation principale">
            {GROUPES.map((g) => (
              <div key={g.service} className="groupe">
                <p className="groupe-service">{g.service}</p>
                {g.pages.map((p) => (
                  <a key={p.chemin} href={`#/${p.chemin}`} aria-current={p === page ? 'page' : undefined}>{p.titre}</a>
                ))}
              </div>
            ))}
          </nav>
          <details className="outils">
            <summary>Outils techniques</summary>
            {OUTILS.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}
          </details>
          <div className="rail-pied">
            <button className="bouton-journal" aria-pressed={journal} onClick={() => setJournal(!journal)}>
              {journal ? 'Masquer les appels' : 'Afficher les appels'}
            </button>
            <p className={`gateway gateway-${enLigne === null ? 'test' : enLigne ? 'ok' : 'ko'}`}>
              <span className="voyant" aria-hidden="true" />
              {enLigne === null ? 'Connexion à la Gateway…' : enLigne ? 'Gateway connectée' : 'Gateway injoignable'}
              <small>{API_URL.replace(/^https?:\/\//, '')}</small>
            </p>
          </div>
        </aside>
        <main className="contenu">
          <Page key={page.chemin + route.params} params={route.params} />
        </main>
        {journal && <Journal onFermer={() => setJournal(false)} />}
      </div>
    </ToastProvider>
  )
}
