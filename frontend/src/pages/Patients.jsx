import { useState } from 'react'
import { api } from '../api.js'
import { useRessource, indexer } from '../hooks.js'
import { ActionConfirmee, Champ, Etat, Filtres, MessageFormulaire, Modale, Statut, useEnvoi, useToast } from '../ui.jsx'
import { fDate, fDateHeure, fMontant, nomMedecin } from '../format.js'

const VIDE = { nom: '', prenom: '', cin: '', telephone: '', email: '', dateNaissance: '' }

export default function Patients() {
  const toast = useToast()
  const [mode, setMode] = useState('nom')
  const [saisie, setSaisie] = useState('')
  const [critere, setCritere] = useState(null) // recherche validée
  const [formulaire, setFormulaire] = useState(null) // { id?, valeurs }
  const [detailId, setDetailId] = useState(null)

  // Liste complète, recherche par nom, ou recherche par CIN (un seul résultat ou 404).
  const patients = useRessource(() => {
    if (!critere) return api.patients()
    if (critere.mode === 'nom') return api.rechercherPatients(critere.valeur)
    return api.patientParCin(critere.valeur).then((p) => [p])
  }, [critere])

  function rechercher(e) {
    e.preventDefault()
    setCritere(saisie.trim() ? { mode, valeur: saisie.trim() } : null)
  }

  async function supprimer(p) {
    try {
      await api.supprimerPatient(p.id)
      toast(`Patient ${p.prenom} ${p.nom} supprimé`)
      patients.recharger()
    } catch (err) { toast(`${err.status || ''} ${err.message}`.trim(), 'erreur') }
  }

  return (
    <>
      <header className="entete entete-actions">
        <div>
          <h1>Patients</h1>
          <p>Recherche par nom ou par CIN, création, modification et suppression.</p>
        </div>
        <button className="btn" onClick={() => setFormulaire({ valeurs: VIDE })}>Nouveau patient</button>
      </header>

      <form className="recherche" onSubmit={rechercher}>
        <Filtres label="Rechercher par" valeur={mode} onChange={setMode}
          options={[{ valeur: 'nom', label: 'Par nom' }, { valeur: 'cin', label: 'Par CIN' }]} />
        <input type="search" value={saisie} onChange={(e) => setSaisie(e.target.value)}
          placeholder={mode === 'nom' ? 'Une partie du nom, par exemple Tra' : 'CIN sur 8 chiffres'}
          aria-label="Recherche" />
        <button className="btn" type="submit">Rechercher</button>
        {critere && <button className="btn btn-discret" type="button" onClick={() => { setSaisie(''); setCritere(null) }}>Tout afficher</button>}
      </form>

      <Etat {...patients} vide={patients.data?.length === 0} messageVide="Aucun patient ne correspond.">
        <div className="table-defile">
          <table>
            <thead><tr><th>N°</th><th>Patient</th><th>CIN</th><th>Téléphone</th><th>Email</th><th>Naissance</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {patients.data?.map((p) => (
                <tr key={p.id}>
                  <td className="nombre">{p.id}</td>
                  <td><button className="lien" onClick={() => setDetailId(p.id)}>{p.prenom} {p.nom}</button></td>
                  <td className="nombre">{p.cin}</td>
                  <td className="nombre">{p.telephone}</td>
                  <td>{p.email || '—'}</td>
                  <td className="nombre">{fDate(p.dateNaissance)}</td>
                  <td className="actions-ligne">
                    <button className="btn btn-petit btn-discret" onClick={() => setFormulaire({ id: p.id, valeurs: { ...VIDE, ...p, email: p.email ?? '' } })}>Modifier</button>
                    <ActionConfirmee libelle="Supprimer" question="Supprimer ?" danger onConfirmer={() => supprimer(p)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Etat>

      <FormulairePatient formulaire={formulaire} onFermer={() => setFormulaire(null)}
        onEnregistre={(p, cree) => { toast(cree ? `Patient ${p.prenom} ${p.nom} ajouté` : 'Patient modifié'); setFormulaire(null); patients.recharger() }} />
      <DetailPatient id={detailId} onFermer={() => setDetailId(null)} />
    </>
  )
}

function FormulairePatient({ formulaire, onFermer, onEnregistre }) {
  const [v, setV] = useState(VIDE)
  const envoi = useEnvoi()
  const [ouvert, setOuvert] = useState(null)
  if (formulaire !== ouvert) { setOuvert(formulaire); if (formulaire) { setV(formulaire.valeurs); envoi.reinitialiser() } }
  const maj = (e) => setV({ ...v, [e.target.name]: e.target.value })

  async function enregistrer(e) {
    e.preventDefault()
    const corps = { nom: v.nom, prenom: v.prenom, cin: v.cin, telephone: v.telephone, email: v.email || null, dateNaissance: v.dateNaissance || null }
    const { ok, r } = await envoi.envoyer(() =>
      formulaire.id ? api.modifierPatient(formulaire.id, corps) : api.ajouterPatient(corps))
    if (ok) onEnregistre(r, !formulaire.id)
  }

  return (
    <Modale titre={formulaire?.id ? 'Modifier le patient' : 'Nouveau patient'} ouverte={!!formulaire} onFermer={onFermer}>
      <form onSubmit={enregistrer} noValidate>
        <div className="grille-2">
          <Champ label="Prénom" nom="prenom" value={v.prenom} onChange={maj} erreurs={envoi.erreurs} />
          <Champ label="Nom" nom="nom" value={v.nom} onChange={maj} erreurs={envoi.erreurs} />
          <Champ label="CIN" nom="cin" value={v.cin} onChange={maj} erreurs={envoi.erreurs} inputMode="numeric" aide="8 chiffres, unique" />
          <Champ label="Téléphone" nom="telephone" value={v.telephone} onChange={maj} erreurs={envoi.erreurs} inputMode="numeric" aide="8 chiffres" />
          <Champ label="Email (facultatif)" nom="email" type="email" value={v.email} onChange={maj} erreurs={envoi.erreurs} />
          <Champ label="Date de naissance" nom="dateNaissance" type="date" value={v.dateNaissance} onChange={maj} erreurs={envoi.erreurs} />
        </div>
        <MessageFormulaire message={envoi.message} />
        <div className="modale-pied">
          <button type="button" className="btn btn-discret" onClick={onFermer}>Fermer</button>
          <button className="btn" disabled={envoi.envoi}>{formulaire?.id ? 'Enregistrer' : 'Ajouter le patient'}</button>
        </div>
      </form>
    </Modale>
  )
}

// Fiche patient : GET /patients/{id}, ses rendez-vous et ses factures.
function DetailPatient({ id, onFermer }) {
  const patient = useRessource(() => (id ? api.patient(id) : Promise.resolve(null)), [id])
  const rdvs = useRessource(() => (id ? api.rendezVousPatient(id) : Promise.resolve([])), [id])
  const factures = useRessource(() => (id ? api.facturesPatient(id) : Promise.resolve([])), [id])
  const medecins = useRessource(() => (id ? api.medecins() : Promise.resolve([])), [id])
  const mMap = indexer(medecins.data)
  const p = patient.data
  return (
    <Modale titre={p ? `${p.prenom} ${p.nom}` : 'Fiche patient'} ouverte={!!id} onFermer={onFermer} large>
      <Etat {...patient}>
        {p && (
          <dl className="fiche">
            <dt>CIN</dt><dd className="nombre">{p.cin}</dd>
            <dt>Téléphone</dt><dd className="nombre">{p.telephone}</dd>
            <dt>Email</dt><dd>{p.email || '—'}</dd>
            <dt>Naissance</dt><dd>{fDate(p.dateNaissance)}</dd>
          </dl>
        )}
      </Etat>
      <h3 className="sous-titre">Rendez-vous</h3>
      <Etat {...rdvs} vide={rdvs.data?.length === 0} messageVide="Aucun rendez-vous.">
        <ul className="liste-simple">
          {rdvs.data?.map((r) => (
            <li key={r.id}><span className="nombre">{fDateHeure(r.dateHeure)}</span><span>{nomMedecin(mMap.get(r.medecinId))}</span><span className="discret">{r.motif || 'Sans motif'}</span><Statut valeur={r.statut} /></li>
          ))}
        </ul>
      </Etat>
      <h3 className="sous-titre">Factures</h3>
      <Etat {...factures} vide={factures.data?.length === 0} messageVide="Aucune facture.">
        <ul className="liste-simple">
          {factures.data?.map((f) => (
            <li key={f.id}><span className="nombre">N° {f.id}</span><span className="nombre">{fDate(f.dateEmission)}</span><span className="nombre">{fMontant(f.montant)}</span><Statut valeur={f.statut} /></li>
          ))}
        </ul>
      </Etat>
    </Modale>
  )
}
