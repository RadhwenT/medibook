import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useRessource } from '../hooks.js'
import { ActionConfirmee, Champ, Etat, MessageFormulaire, Modale, useEnvoi, useToast } from '../ui.jsx'
import { fMontant } from '../format.js'

export default function Specialites() {
  const toast = useToast()
  const specialites = useRessource(() => api.specialites())
  const medecins = useRessource(() => api.medecins())
  const [formulaire, setFormulaire] = useState(null) // { id? }

  const nbMedecins = (id) => (medecins.data ?? []).filter((m) => m.specialite?.id === id).length

  async function supprimer(s) {
    try {
      await api.supprimerSpecialite(s.id)
      toast(`Spécialité ${s.nom} supprimée`)
      specialites.recharger()
    } catch (err) { toast(`${err.status || ''} ${err.message}`.trim(), 'erreur') }
  }

  return (
    <>
      <header className="entete entete-actions">
        <div>
          <h1>Spécialités</h1>
          <p>Le tarif d'une spécialité est le montant facturé à la fin de chaque consultation. Une spécialité qui a des médecins ne peut pas être supprimée.</p>
        </div>
        <button className="btn" onClick={() => setFormulaire({})}>Nouvelle spécialité</button>
      </header>

      <Etat {...specialites} vide={specialites.data?.length === 0} messageVide="Aucune spécialité.">
        <div className="table-defile">
          <table>
            <thead><tr><th>N°</th><th>Spécialité</th><th className="droite">Tarif</th><th className="droite">Médecins</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {specialites.data?.map((s) => (
                <tr key={s.id}>
                  <td className="nombre">{s.id}</td>
                  <td>{s.nom}</td>
                  <td className="nombre droite">{fMontant(s.tarif)}</td>
                  <td className="nombre droite">{medecins.data ? nbMedecins(s.id) : '…'}</td>
                  <td className="actions-ligne">
                    <button className="btn btn-petit btn-discret" onClick={() => setFormulaire({ id: s.id })}>Modifier</button>
                    <ActionConfirmee libelle="Supprimer" question="Supprimer ?" danger onConfirmer={() => supprimer(s)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Etat>

      <FormulaireSpecialite formulaire={formulaire} onFermer={() => setFormulaire(null)}
        onEnregistre={(s, cree) => { toast(cree ? `Spécialité ${s.nom} ajoutée` : 'Spécialité modifiée'); setFormulaire(null); specialites.recharger() }} />
    </>
  )
}

// En modification, la spécialité est relue avec GET /specialites/{id}.
function FormulaireSpecialite({ formulaire, onFermer, onEnregistre }) {
  const [v, setV] = useState({ nom: '', tarif: '' })
  const envoi = useEnvoi()
  const { reinitialiser } = envoi
  useEffect(() => {
    if (!formulaire) return
    reinitialiser()
    setV({ nom: '', tarif: '' })
    if (formulaire.id) api.specialite(formulaire.id).then((s) => setV({ nom: s.nom, tarif: String(s.tarif) })).catch(() => {})
  }, [formulaire, reinitialiser])
  const maj = (e) => setV({ ...v, [e.target.name]: e.target.value })

  async function enregistrer(e) {
    e.preventDefault()
    const corps = { nom: v.nom, tarif: v.tarif === '' ? null : Number(v.tarif) }
    const { ok, r } = await envoi.envoyer(() =>
      formulaire.id ? api.modifierSpecialite(formulaire.id, corps) : api.ajouterSpecialite(corps))
    if (ok) onEnregistre(r, !formulaire.id)
  }

  return (
    <Modale titre={formulaire?.id ? 'Modifier la spécialité' : 'Nouvelle spécialité'} ouverte={!!formulaire} onFermer={onFermer}>
      <form onSubmit={enregistrer} noValidate>
        <Champ label="Nom" nom="nom" value={v.nom} onChange={maj} erreurs={envoi.erreurs} aide="Unique" />
        <Champ label="Tarif de consultation (DT)" nom="tarif" type="number" step="0.001" min="0" value={v.tarif} onChange={maj} erreurs={envoi.erreurs} />
        <MessageFormulaire message={envoi.message} />
        <div className="modale-pied">
          <button type="button" className="btn btn-discret" onClick={onFermer}>Fermer</button>
          <button className="btn" disabled={envoi.envoi}>{formulaire?.id ? 'Enregistrer' : 'Ajouter la spécialité'}</button>
        </div>
      </form>
    </Modale>
  )
}
