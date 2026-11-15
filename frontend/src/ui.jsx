import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

// ---------- Messages de confirmation / d'erreur ----------
const ToastContext = createContext(() => {})
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const afficher = useCallback((texte, type = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, texte, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
  }, [])
  return (
    <ToastContext.Provider value={afficher}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast toast-${t.type}`}>{t.texte}</div>)}
      </div>
    </ToastContext.Provider>
  )
}

// ---------- États de chargement ----------
export function Etat({ chargement, erreur, vide, messageVide, recharger, children }) {
  if (chargement) return <p className="etat">Chargement…</p>
  if (erreur)
    return (
      <div className="etat etat-erreur">
        <p>{erreur.status ? <strong>{erreur.status} </strong> : null}{erreur.message}</p>
        {recharger && !(erreur.status >= 400 && erreur.status < 500) && <button className="btn btn-discret btn-petit" onClick={recharger}>Réessayer</button>}
      </div>
    )
  if (vide) return <p className="etat">{messageVide}</p>
  return children
}

const LIBELLES = {
  PLANIFIE: 'Planifié', ANNULE: 'Annulé', TERMINE: 'Terminé',
  IMPAYEE: 'À payer', PAYEE: 'Payée', LIBRE: 'Libre', RESERVE: 'Réservé',
}
export function Statut({ valeur }) {
  return <span className={`statut statut-${valeur.toLowerCase()}`}>{LIBELLES[valeur] ?? valeur}</span>
}

export function Filtres({ options, valeur, onChange, label }) {
  return (
    <div className="filtres" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.valeur ?? 'tous'} type="button" className="filtre" aria-pressed={valeur === o.valeur}
          onClick={() => onChange(o.valeur)}>{o.label}</button>
      ))}
    </div>
  )
}

// ---------- Fenêtre modale (élément <dialog> natif) ----------
export function Modale({ titre, ouverte, onFermer, children, large }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (ouverte && !d.open) d.showModal()
    if (!ouverte && d.open) d.close()
  }, [ouverte])
  return (
    <dialog ref={ref} className={`modale ${large ? 'modale-large' : ''}`} onClose={onFermer}
      onClick={(e) => { if (e.target === ref.current) onFermer() }}>
      {ouverte && (
        <div className="modale-corps">
          <header className="modale-entete">
            <h2>{titre}</h2>
            <button type="button" className="fermer" onClick={onFermer} aria-label="Fermer">×</button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  )
}

// ---------- Formulaires ----------
export function Champ({ label, nom, erreurs, aide, children, ...props }) {
  const id = `champ-${nom}`
  return (
    <div className={`champ ${erreurs?.[nom] ? 'champ-erreur' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children ?? <input id={id} name={nom} {...props} />}
      {erreurs?.[nom] ? <p className="champ-message">{erreurs[nom]}</p> : aide ? <p className="champ-aide">{aide}</p> : null}
    </div>
  )
}

// Gère l'envoi d'un formulaire : erreurs par champ (400) et message global (404, 409, 503).
export function useEnvoi() {
  const [etat, setEtat] = useState({ envoi: false, erreurs: null, message: null })
  const envoyer = useCallback(async (action) => {
    setEtat({ envoi: true, erreurs: null, message: null })
    try {
      const r = await action()
      setEtat({ envoi: false, erreurs: null, message: null })
      return { ok: true, r }
    } catch (err) {
      setEtat({ envoi: false, erreurs: err.champs, message: err.champs ? null : `${err.status || ''} ${err.message}`.trim() })
      return { ok: false, err }
    }
  }, [])
  const reinitialiser = useCallback(() => setEtat({ envoi: false, erreurs: null, message: null }), [])
  return { ...etat, envoyer, reinitialiser }
}

export function MessageFormulaire({ message }) {
  return message ? <p className="message-formulaire" role="alert">{message}</p> : null
}

// ---------- Action en deux temps (pas de boîte de dialogue du navigateur) ----------
export function ActionConfirmee({ libelle, question, onConfirmer, danger, desactive }) {
  const [demande, setDemande] = useState(false)
  if (!demande)
    return (
      <button type="button" className={`btn btn-petit ${danger ? 'btn-discret btn-discret-danger' : 'btn-discret'}`}
        disabled={desactive} onClick={() => setDemande(true)}>{libelle}</button>
    )
  return (
    <span className="confirmer-ligne">
      {question}
      <button type="button" className={`btn btn-petit ${danger ? 'btn-danger' : ''}`}
        onClick={() => { setDemande(false); onConfirmer() }}>Oui</button>
      <button type="button" className="btn btn-petit btn-discret" onClick={() => setDemande(false)}>Non</button>
    </span>
  )
}

// Petite étiquette qui rappelle l'endpoint utilisé par une zone de l'écran.
export function Endpoint({ children }) {
  return <code className="endpoint">{children}</code>
}
