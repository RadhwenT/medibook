import { useCallback, useEffect, useState } from 'react'

// Charge une ressource et expose { data, erreur, chargement, recharger }.
export function useRessource(charger, deps = []) {
  const [etat, setEtat] = useState({ data: null, erreur: null, chargement: true })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lancer = useCallback(charger, deps)
  const recharger = useCallback(() => {
    setEtat((e) => ({ ...e, chargement: e.data === null }))
    return lancer()
      .then((data) => setEtat({ data, erreur: null, chargement: false }))
      .catch((erreur) => setEtat({ data: null, erreur, chargement: false }))
  }, [lancer])
  useEffect(() => { recharger() }, [recharger])
  return { ...etat, recharger }
}

// Table id -> objet, pour afficher des noms à partir des ids.
export function indexer(liste) {
  return new Map((liste ?? []).map((x) => [x.id, x]))
}
