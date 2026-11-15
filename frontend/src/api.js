import { journaliser, serviceDe } from './journal.js'

// Toutes les requêtes passent par l'API Gateway (port 8080).
// L'adresse peut être changée au build : VITE_API_URL=http://... npm run build
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

export class ApiError extends Error {
  constructor(status, message, champs = null) {
    super(message)
    this.status = status
    this.champs = champs // erreurs de validation (400) : { champ: message }
  }
}

// Le back renvoie :
//  - 400 : un objet { champ: message } (validation des DTO)
//  - 404 / 409 / 503 : un texte (GlobalHandlerException)
function versErreur(status, texte) {
  try {
    const json = JSON.parse(texte)
    if (json && typeof json === 'object') {
      if (json.message) return new ApiError(status, json.message)
      return new ApiError(status, Object.values(json).join('. '), json)
    }
  } catch { /* texte brut */ }
  if (texte) return new ApiError(status, texte)
  if (status === 503) return new ApiError(status, 'Service indisponible, réessayez plus tard')
  return new ApiError(status, `Erreur ${status}`)
}

async function requete(methode, chemin, corps, { silencieux = false } = {}) {
  const debut = performance.now()
  const trace = (status, reponse) => !silencieux && journaliser({
    methode, chemin, corps, status, reponse,
    service: serviceDe(chemin), duree: Math.round(performance.now() - debut),
  })
  let res
  try {
    res = await fetch(API_URL + chemin, {
      method: methode,
      headers: corps ? { 'Content-Type': 'application/json' } : undefined,
      body: corps ? JSON.stringify(corps) : undefined,
    })
  } catch {
    trace(0, "Pas de réponse de l'API Gateway")
    throw new ApiError(0, "Impossible de joindre l'API Gateway sur " + API_URL)
  }
  const texte = res.status === 204 ? '' : await res.text()
  let donnees = texte
  try { donnees = texte ? JSON.parse(texte) : null } catch { /* texte brut */ }
  trace(res.status, donnees)
  if (!res.ok) throw versErreur(res.status, texte)
  return donnees
}

const q = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== '')).toString()
  return s ? '?' + s : ''
}
const enc = encodeURIComponent

export const api = {
  // ---- patient-service ----
  patients: () => requete('GET', '/patients'),
  patient: (id) => requete('GET', `/patients/${id}`),
  patientParCin: (cin) => requete('GET', `/patients/cin/${enc(cin)}`),
  rechercherPatients: (nom) => requete('GET', `/patients/recherche${q({ nom })}`),
  ajouterPatient: (p) => requete('POST', '/patients', p),
  modifierPatient: (id, p) => requete('PUT', `/patients/${id}`, p),
  supprimerPatient: (id) => requete('DELETE', `/patients/${id}`),

  // ---- medecin-service : spécialités ----
  specialites: () => requete('GET', '/specialites'),
  specialite: (id) => requete('GET', `/specialites/${id}`),
  ajouterSpecialite: (s) => requete('POST', '/specialites', s),
  modifierSpecialite: (id, s) => requete('PUT', `/specialites/${id}`, s),
  supprimerSpecialite: (id) => requete('DELETE', `/specialites/${id}`),

  // ---- medecin-service : médecins ----
  medecins: (specialiteId) => requete('GET', `/medecins${q({ specialiteId })}`),
  medecin: (id) => requete('GET', `/medecins/${id}`),
  rechercherMedecins: (nom) => requete('GET', `/medecins/recherche${q({ nom })}`),
  ajouterMedecin: (m) => requete('POST', '/medecins', m),
  modifierMedecin: (id, m) => requete('PUT', `/medecins/${id}`, m),
  supprimerMedecin: (id) => requete('DELETE', `/medecins/${id}`),

  // ---- medecin-service : créneaux ----
  creneaux: (medecinId, disponibles = false) =>
    requete('GET', `/medecins/${medecinId}/creneaux${q({ disponibles })}`),
  creneau: (id) => requete('GET', `/creneaux/${id}`),
  ajouterCreneau: (medecinId, c) => requete('POST', `/medecins/${medecinId}/creneaux`, c),
  reserverCreneau: (id) => requete('PUT', `/creneaux/${id}/reserver`),
  libererCreneau: (id) => requete('PUT', `/creneaux/${id}/liberer`),
  supprimerCreneau: (id) => requete('DELETE', `/creneaux/${id}`),

  // ---- rendezvous-service ----
  rendezVous: (statut) => requete('GET', `/rendezvous${q({ statut })}`),
  unRendezVous: (id) => requete('GET', `/rendezvous/${enc(id)}`),
  rendezVousPatient: (patientId) => requete('GET', `/rendezvous/patient/${patientId}`),
  rendezVousMedecin: (medecinId) => requete('GET', `/rendezvous/medecin/${medecinId}`),
  prendreRendezVous: (r) => requete('POST', '/rendezvous', r),
  annuler: (id) => requete('PUT', `/rendezvous/${enc(id)}/annuler`),
  terminer: (id) => requete('PUT', `/rendezvous/${enc(id)}/terminer`),

  // ---- facturation-service ----
  factures: (statut) => requete('GET', `/factures${q({ statut })}`),
  facture: (id) => requete('GET', `/factures/${id}`),
  factureRendezVous: (rendezVousId) => requete('GET', `/factures/rendezvous/${enc(rendezVousId)}`),
  facturesPatient: (patientId) => requete('GET', `/factures/patient/${patientId}`),
  emettreFacture: (f) => requete('POST', '/factures', f),
  payer: (id, mode) => requete('PUT', `/factures/${id}/payer${q({ mode })}`),

  // Voyant de la barre latérale : non journalisé pour ne pas encombrer le journal.
  ping: () => requete('GET', '/specialites', null, { silencieux: true }),
}
