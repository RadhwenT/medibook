import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { useRessource, indexer } from '../hooks.js'
import { ActionConfirmee, Champ, Etat, Filtres, MessageFormulaire, Modale, Statut, useEnvoi, useToast } from '../ui.jsx'
import { fDate, fDateHeure, fHeure, fJourCourt, fMontant, nomPatient, versSaisie } from '../format.js'

const VIDE = { nom: '', prenom: '', telephone: '', email: '', specialiteId: '' }

export default function Medecins() {
  const toast = useToast()
  const [specialiteId, setSpecialiteId] = useState(null)
  const [saisie, setSaisie] = useState('')
  const [nom, setNom] = useState(null)
  const specialites = useRessource(() => api.specialites())
  // Filtre par spécialité (GET /medecins?specialiteId=) ou recherche par nom (GET /medecins/recherche?nom=)
  const medecins = useRessource(() => (nom ? api.rechercherMedecins(nom) : api.medecins(specialiteId)), [specialiteId, nom])
  const [dispos, setDispos] = useState({})
  const [formulaire, setFormulaire] = useState(null)
  const [agendaId, setAgendaId] = useState(null)

  const chargerDispos = (liste) => liste?.forEach((m) =>
    api.creneaux(m.id, true)
      .then((c) => setDispos((d) => ({ ...d, [m.id]: c.filter((x) => new Date(x.debut) > new Date()) })))
      .catch(() => setDispos((d) => ({ ...d, [m.id]: null }))))
  useEffect(() => { chargerDispos(medecins.data) }, [medecins.data])

  async function supprimer(m) {
    try {
      await api.supprimerMedecin(m.id)
      toast(`Dr ${m.prenom} ${m.nom} supprimé`)
      medecins.recharger()
    } catch (err) { toast(`${err.status || ''} ${err.message}`.trim(), 'erreur') }
  }

  return (
    <>
      <header className="entete entete-actions">
        <div>
          <h1>Médecins</h1>
          <p>Chaque médecin a une spécialité et un agenda de créneaux. Un médecin qui a des créneaux ne peut pas être supprimé.</p>
        </div>
        <button className="btn" onClick={() => setFormulaire({ valeurs: VIDE })}>Nouveau médecin</button>
      </header>

      <form className="recherche" onSubmit={(e) => { e.preventDefault(); setNom(saisie.trim() || null) }}>
        <input type="search" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Rechercher un médecin par nom" aria-label="Rechercher un médecin par nom" />
        <button className="btn" type="submit">Rechercher</button>
        {nom && <button className="btn btn-discret" type="button" onClick={() => { setSaisie(''); setNom(null) }}>Tout afficher</button>}
      </form>

      {specialites.data && !nom && (
        <Filtres label="Spécialité" valeur={specialiteId} onChange={setSpecialiteId}
          options={[{ valeur: null, label: 'Toutes' }, ...specialites.data.map((s) => ({ valeur: s.id, label: s.nom }))]} />
      )}

      <Etat {...medecins} vide={medecins.data?.length === 0} messageVide="Aucun médecin ne correspond.">
        <ul className="medecins">
          {medecins.data?.map((m) => {
            const libres = dispos[m.id]
            return (
              <li key={m.id} className="medecin">
                <div className="medecin-identite">
                  <h2>Dr {m.prenom} {m.nom}</h2>
                  <p>{m.specialite?.nom}, consultation à {fMontant(m.specialite?.tarif)}</p>
                  <p className="contacts"><span>{m.telephone}</span>{m.email && <span>{m.email}</span>}</p>
                </div>
                <div className="medecin-dispo">
                  {libres === undefined && <span className="discret">…</span>}
                  {libres === null && <span className="discret">Créneaux indisponibles</span>}
                  {libres?.length === 0 && <span className="discret">Aucun créneau libre</span>}
                  {libres?.length > 0 && (
                    <>
                      <span className="prochain">{fJourCourt(libres[0].debut)}, {fHeure(libres[0].debut)}</span>
                      <span className="discret">{libres.length} créneau{libres.length > 1 ? 'x' : ''} libre{libres.length > 1 ? 's' : ''}</span>
                    </>
                  )}
                </div>
                <div className="medecin-actions">
                  <a className="btn btn-petit" href={`#/prendre?medecin=${m.id}`} aria-disabled={!libres?.length || undefined}>Prendre rendez-vous</a>
                  <button className="btn btn-petit btn-discret" onClick={() => setAgendaId(m.id)}>Agenda</button>
                  <button className="btn btn-petit btn-discret" onClick={() => setFormulaire({ id: m.id, valeurs: { ...VIDE, ...m, email: m.email ?? '', specialiteId: String(m.specialite?.id ?? '') } })}>Modifier</button>
                  <ActionConfirmee libelle="Supprimer" question="Supprimer ?" danger onConfirmer={() => supprimer(m)} />
                </div>
              </li>
            )
          })}
        </ul>
      </Etat>

      <FormulaireMedecin formulaire={formulaire} specialites={specialites.data ?? []} onFermer={() => setFormulaire(null)}
        onEnregistre={(m, cree) => { toast(cree ? `Dr ${m.prenom} ${m.nom} ajouté` : 'Médecin modifié'); setFormulaire(null); medecins.recharger() }} />
      <Agenda medecinId={agendaId} onFermer={() => { setAgendaId(null); chargerDispos(medecins.data) }} />
    </>
  )
}

function FormulaireMedecin({ formulaire, specialites, onFermer, onEnregistre }) {
  const [v, setV] = useState(VIDE)
  const [ouvert, setOuvert] = useState(null)
  const envoi = useEnvoi()
  if (formulaire !== ouvert) { setOuvert(formulaire); if (formulaire) { setV(formulaire.valeurs); envoi.reinitialiser() } }
  const maj = (e) => setV({ ...v, [e.target.name]: e.target.value })

  async function enregistrer(e) {
    e.preventDefault()
    const corps = { nom: v.nom, prenom: v.prenom, telephone: v.telephone, email: v.email || null, specialiteId: v.specialiteId ? Number(v.specialiteId) : null }
    const { ok, r } = await envoi.envoyer(() =>
      formulaire.id ? api.modifierMedecin(formulaire.id, corps) : api.ajouterMedecin(corps))
    if (ok) onEnregistre(r, !formulaire.id)
  }

  return (
    <Modale titre={formulaire?.id ? 'Modifier le médecin' : 'Nouveau médecin'} ouverte={!!formulaire} onFermer={onFermer}>
      <form onSubmit={enregistrer} noValidate>
        <div className="grille-2">
          <Champ label="Prénom" nom="prenom" value={v.prenom} onChange={maj} erreurs={envoi.erreurs} />
          <Champ label="Nom" nom="nom" value={v.nom} onChange={maj} erreurs={envoi.erreurs} />
          <Champ label="Téléphone" nom="telephone" value={v.telephone} onChange={maj} erreurs={envoi.erreurs} inputMode="numeric" aide="8 chiffres" />
          <Champ label="Email (facultatif)" nom="email" type="email" value={v.email} onChange={maj} erreurs={envoi.erreurs} />
        </div>
        <Champ label="Spécialité" nom="specialiteId" erreurs={envoi.erreurs}>
          <select id="champ-specialiteId" name="specialiteId" value={v.specialiteId} onChange={maj}>
            <option value="">Choisir une spécialité</option>
            {specialites.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
          </select>
        </Champ>
        <MessageFormulaire message={envoi.message} />
        <div className="modale-pied">
          <button type="button" className="btn btn-discret" onClick={onFermer}>Fermer</button>
          <button className="btn" disabled={envoi.envoi}>{formulaire?.id ? 'Enregistrer' : 'Ajouter le médecin'}</button>
        </div>
      </form>
    </Modale>
  )
}

// Agenda d'un médecin : GET /medecins/{id}, ses créneaux (ajout, réservation, libération, suppression)
// et ses rendez-vous (GET /rendezvous/medecin/{id}).
function Agenda({ medecinId, onFermer }) {
  const toast = useToast()
  const [libresSeuls, setLibresSeuls] = useState(false)
  const medecin = useRessource(() => (medecinId ? api.medecin(medecinId) : Promise.resolve(null)), [medecinId])
  const creneaux = useRessource(() => (medecinId ? api.creneaux(medecinId, libresSeuls) : Promise.resolve([])), [medecinId, libresSeuls])
  const rdvs = useRessource(() => (medecinId ? api.rendezVousMedecin(medecinId) : Promise.resolve([])), [medecinId])
  const patients = useRessource(() => (medecinId ? api.patients() : Promise.resolve([])), [medecinId])
  const pMap = indexer(patients.data)
  const envoi = useEnvoi()
  const demain = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d }
  const [nouveau, setNouveau] = useState({ debut: '', fin: '' })
  useEffect(() => {
    if (!medecinId) return
    const d = demain(); const f = new Date(d.getTime() + 30 * 60000)
    setNouveau({ debut: versSaisie(d), fin: versSaisie(f) }); envoi.reinitialiser(); setLibresSeuls(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [medecinId])

  async function ajouter(e) {
    e.preventDefault()
    const { ok } = await envoi.envoyer(() => api.ajouterCreneau(medecinId, { debut: nouveau.debut || null, fin: nouveau.fin || null }))
    if (ok) {
      toast('Créneau ajouté')
      const f = new Date(nouveau.fin); const f2 = new Date(f.getTime() + 30 * 60000)
      setNouveau({ debut: versSaisie(f), fin: versSaisie(f2) })
      creneaux.recharger()
    }
  }

  async function agir(action, c, message) {
    try { await action(c.id); toast(message); creneaux.recharger() } catch (err) { toast(`${err.status || ''} ${err.message}`.trim(), 'erreur') }
  }

  const m = medecin.data
  return (
    <Modale titre={m ? `Agenda du Dr ${m.prenom} ${m.nom}` : 'Agenda'} ouverte={!!medecinId} onFermer={onFermer} large>
      {m && <p className="discret">{m.specialite?.nom}, {fMontant(m.specialite?.tarif)} la consultation</p>}

      <form className="ajout-creneau" onSubmit={ajouter} noValidate>
        <Champ label="Début" nom="debut" type="datetime-local" step="900" value={nouveau.debut} erreurs={envoi.erreurs}
          onChange={(e) => setNouveau({ ...nouveau, debut: e.target.value })} />
        <Champ label="Fin" nom="fin" type="datetime-local" step="900" value={nouveau.fin} erreurs={envoi.erreurs}
          onChange={(e) => setNouveau({ ...nouveau, fin: e.target.value })} />
        <button className="btn" disabled={envoi.envoi}>Ajouter le créneau</button>
      </form>
      {envoi.erreurs?.plageValide && <p className="message-formulaire">{envoi.erreurs.plageValide}</p>}
      <MessageFormulaire message={envoi.message} />

      <div className="barre">
        <h3 className="sous-titre">Créneaux</h3>
        <Filtres label="Créneaux" valeur={libresSeuls} onChange={setLibresSeuls}
          options={[{ valeur: false, label: 'Tous' }, { valeur: true, label: 'Libres seulement' }]} />
      </div>
      <p className="discret note">Réserver et libérer sont normalement appelés par rendezvous-service (OpenFeign) ; les boutons permettent de les montrer directement.</p>
      <Etat {...creneaux} vide={creneaux.data?.length === 0} messageVide="Aucun créneau.">
        <div className="table-defile">
          <table>
            <thead><tr><th>N°</th><th>Date</th><th>Horaire</th><th>État</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {creneaux.data?.map((c) => (
                <tr key={c.id}>
                  <td className="nombre">{c.id}</td>
                  <td className="nombre">{fDate(c.debut)}</td>
                  <td className="nombre">{fHeure(c.debut)} à {fHeure(c.fin)}</td>
                  <td><Statut valeur={c.disponible ? 'LIBRE' : 'RESERVE'} /></td>
                  <td className="actions-ligne">
                    {c.disponible
                      ? <button className="btn btn-petit btn-discret" onClick={() => agir(api.reserverCreneau, c, `Créneau ${c.id} réservé`)}>Réserver</button>
                      : <button className="btn btn-petit btn-discret" onClick={() => agir(api.libererCreneau, c, `Créneau ${c.id} libéré`)}>Libérer</button>}
                    <ActionConfirmee libelle="Supprimer" question="Supprimer ?" danger onConfirmer={() => agir(api.supprimerCreneau, c, `Créneau ${c.id} supprimé`)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Etat>

      <h3 className="sous-titre">Rendez-vous de ce médecin</h3>
      <Etat {...rdvs} vide={rdvs.data?.length === 0} messageVide="Aucun rendez-vous.">
        <ul className="liste-simple">
          {rdvs.data?.map((r) => (
            <li key={r.id}><span className="nombre">{fDateHeure(r.dateHeure)}</span><span>{nomPatient(pMap.get(r.patientId))}</span><span className="discret">{r.motif || 'Sans motif'}</span><Statut valeur={r.statut} /></li>
          ))}
        </ul>
      </Etat>
    </Modale>
  )
}
