import { useSyncExternalStore } from 'react'

// Journal des appels HTTP : chaque requête envoyée à la Gateway y est enregistrée
// pour montrer, pendant la démonstration, quel endpoint est appelé et ce qu'il répond.
let entrees = []
const abonnes = new Set()
const notifier = () => abonnes.forEach((f) => f())

// Le préfixe du chemin indique le microservice qui traite la requête (routes de la Gateway).
export function serviceDe(chemin) {
  if (chemin.startsWith('/patients')) return 'patient-service'
  if (/^\/(medecins|specialites|creneaux)/.test(chemin)) return 'medecin-service'
  if (chemin.startsWith('/rendezvous')) return 'rendezvous-service'
  if (chemin.startsWith('/factures')) return 'facturation-service'
  return '?'
}

export function journaliser(entree) {
  entrees = [{ id: Date.now() + Math.random(), ...entree }, ...entrees].slice(0, 80)
  notifier()
}
export function viderJournal() { entrees = []; notifier() }

export function useJournal() {
  return useSyncExternalStore(
    (f) => { abonnes.add(f); return () => abonnes.delete(f) },
    () => entrees,
  )
}
