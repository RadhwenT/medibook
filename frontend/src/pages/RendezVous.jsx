import { useMemo, useState } from 'react'
import { api } from '../api.js'
import { useRessource, indexer } from '../hooks.js'
import { ActionConfirmee, Etat, Filtres, Modale, Statut, useToast } from '../ui.jsx'
import { fDate, fDateHeure, fHeure, fMontant, nomMedecin, nomPatient } from '../format.js'

const STATUTS = [
  { valeur: null, label: 'Tous' },
  { valeur: 'PLANIFIE', label: 'Planifiés' },
  { valeur: 'TERMINE', label: 'Terminés' },
  { valeur: 'ANNULE', label: 'Annulés' },
]

export default function RendezVous() {
  const toast = useToast()
  const [statut, setStatut] = useState('PLANIFIE')
  const [patientId, setPatientId] = useState('')
  const [medecinId, setMedecinId] = useState('')
  const [reference, setReference] = useState('')
  const [detailId, setDetailId] = useState(null)
  const patients = useRessource(() => api.patients())
  const medecins = useRessource(() => api.medecins())
  const pMap = useMemo(() => indexer(patients.data), [patients.data])
  const mMap = useMemo(() => indexer(medecins.data), [medecins.data])

  // Source : GET /rendezvous/patient/{id}, /rendezvous/medecin/{id} ou /rendezvous?statut=
  const rdvs = useRessource(() => {
    if (patientId) return api.rendezVousPatient(patientId)
    if (medecinId) return api.rendezVousMedecin(medecinId)
    return api.rendezVous(statut)
  }, [statut, patientId, medecinId])

  const liste = useMemo(() => [...(rdvs.data ?? [])]
    .filter((r) => !(patientId || medecinId) || !statut || r.statut === statut)
    .sort((a, b) => a.dateHeure.localeCompare(b.dateHeure)), [rdvs.data, statut, patientId, medecinId])

  async function agir(r, action) {
    try {
      if (action === 'annuler') {
        await api.annuler(r.id)
        toast('Rendez-vous annulé, le créneau est de nouveau libre')
      } else {
        await api.terminer(r.id)
        toast('Consultation terminée, la facture a été émise')
      }
      rdvs.recharger()
    } catch (err) {
      toast(`${err.status || ''} ${err.message}`.trim(), 'erreur')
    }
  }

  return (
    <>
      <header className="entete">
        <h1>Rendez-vous</h1>
        <p>Terminer une consultation émet automatiquement la facture. L'annulation reste possible jusqu'à 24 h avant.</p>
      </header>

      <div className="barre-filtres">
        <Filtres label="Statut" options={STATUTS} valeur={statut} onChange={setStatut} />
        <select value={patientId} onChange={(e) => { setPatientId(e.target.value); setMedecinId('') }} aria-label="Filtrer par patient">
          <option value="">Tous les patients</option>
          {patients.data?.map((p) => <option key={p.id} value={p.id}>{p.prenom} {p.nom}</option>)}
        </select>
        <select value={medecinId} onChange={(e) => { setMedecinId(e.target.value); setPatientId('') }} aria-label="Filtrer par médecin">
          <option value="">Tous les médecins</option>
          {medecins.data?.map((m) => <option key={m.id} value={m.id}>Dr {m.prenom} {m.nom}</option>)}
        </select>
        <form className="reference" onSubmit={(e) => { e.preventDefault(); if (reference.trim()) setDetailId(reference.trim()) }}>
          <input type="search" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Référence d'un rendez-vous" aria-label="Référence d'un rendez-vous" />
          <button className="btn btn-discret" type="submit">Ouvrir</button>
        </form>
      </div>

      <Etat {...rdvs} vide={liste.length === 0} messageVide="Aucun rendez-vous ne correspond.">
        <div className="table-defile">
          <table>
            <thead>
              <tr><th>Date</th><th>Heure</th><th>Patient</th><th>Médecin</th><th>Motif</th><th>Statut</th><th><span className="sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {liste.map((r) => (
                <tr key={r.id}>
                  <td className="nombre"><button className="lien" onClick={() => setDetailId(r.id)}>{fDate(r.dateHeure)}</button></td>
                  <td className="nombre">{fHeure(r.dateHeure)}</td>
                  <td>{nomPatient(pMap.get(r.patientId))}</td>
                  <td>{nomMedecin(mMap.get(r.medecinId))}</td>
                  <td className="motif">{r.motif || '—'}</td>
                  <td><Statut valeur={r.statut} /></td>
                  <td className="actions-ligne">
                    {r.statut === 'PLANIFIE' && (
                      <>
                        <ActionConfirmee libelle="Terminer" question="Émettre la facture ?" onConfirmer={() => agir(r, 'terminer')} />
                        <ActionConfirmee libelle="Annuler" question="Annuler ce rendez-vous ?" danger onConfirmer={() => agir(r, 'annuler')} />
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Etat>

      <DetailRendezVous id={detailId} onFermer={() => setDetailId(null)} />
    </>
  )
}

// Fiche complète : le rendez-vous puis, à partir de ses ids, le patient, le créneau (et son médecin)
// et la facture. Chaque bloc vient d'un microservice différent.
function DetailRendezVous({ id, onFermer }) {
  const rdv = useRessource(() => (id ? api.unRendezVous(id) : Promise.resolve(null)), [id])
  const r = rdv.data
  const patient = useRessource(() => (r ? api.patient(r.patientId) : Promise.resolve(null)), [r])
  const creneau = useRessource(() => (r ? api.creneau(r.creneauId) : Promise.resolve(null)), [r])
  const facture = useRessource(() => (r?.statut === 'TERMINE' ? api.factureRendezVous(r.id) : Promise.resolve(null)), [r])
  return (
    <Modale titre="Rendez-vous" ouverte={!!id} onFermer={onFermer} large>
      <Etat {...rdv}>
        {r && (
          <div className="chaine">
            <section>
              <h3>rendezvous-service</h3>
              <dl className="fiche">
                <dt>Référence</dt><dd className="mono">{r.id}</dd>
                <dt>Date</dt><dd>{fDateHeure(r.dateHeure)}</dd>
                <dt>Motif</dt><dd>{r.motif || '—'}</dd>
                <dt>Statut</dt><dd><Statut valeur={r.statut} /></dd>
                <dt>Créé le</dt><dd>{fDateHeure(r.dateCreation)}</dd>
              </dl>
            </section>
            <section>
              <h3>patient-service</h3>
              <Etat {...patient}>
                {patient.data && (
                  <dl className="fiche">
                    <dt>Patient</dt><dd>{nomPatient(patient.data)}</dd>
                    <dt>CIN</dt><dd className="nombre">{patient.data.cin}</dd>
                    <dt>Téléphone</dt><dd className="nombre">{patient.data.telephone}</dd>
                  </dl>
                )}
              </Etat>
            </section>
            <section>
              <h3>medecin-service</h3>
              <Etat {...creneau}>
                {creneau.data && (
                  <dl className="fiche">
                    <dt>Médecin</dt><dd>{nomMedecin(creneau.data.medecin)}</dd>
                    <dt>Spécialité</dt><dd>{creneau.data.medecin?.specialite?.nom}</dd>
                    <dt>Créneau</dt><dd>N° {creneau.data.id}, {fHeure(creneau.data.debut)} à {fHeure(creneau.data.fin)}</dd>
                    <dt>État</dt><dd><Statut valeur={creneau.data.disponible ? 'LIBRE' : 'RESERVE'} /></dd>
                  </dl>
                )}
              </Etat>
            </section>
            <section>
              <h3>facturation-service</h3>
              {r.statut !== 'TERMINE'
                ? <p className="discret">La facture est émise quand la consultation est terminée.</p>
                : (
                  <Etat {...facture}>
                    {facture.data && (
                      <dl className="fiche">
                        <dt>Facture</dt><dd className="nombre">N° {facture.data.id}</dd>
                        <dt>Montant</dt><dd className="nombre">{fMontant(facture.data.montant)}</dd>
                        <dt>Statut</dt><dd><Statut valeur={facture.data.statut} /></dd>
                      </dl>
                    )}
                  </Etat>
                )}
            </section>
          </div>
        )}
      </Etat>
    </Modale>
  )
}
