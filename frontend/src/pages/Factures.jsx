import { useMemo, useState } from 'react'
import { api } from '../api.js'
import { useRessource, indexer } from '../hooks.js'
import { Champ, Etat, Filtres, MessageFormulaire, Modale, Statut, useEnvoi, useToast } from '../ui.jsx'
import { fDate, fDateHeure, fMontant, nomPatient } from '../format.js'

const STATUTS = [
  { valeur: null, label: 'Toutes' },
  { valeur: 'IMPAYEE', label: 'À payer' },
  { valeur: 'PAYEE', label: 'Payées' },
]
const MODES = [
  { valeur: 'ESPECES', label: 'Espèces' },
  { valeur: 'CARTE', label: 'Carte' },
  { valeur: 'CHEQUE', label: 'Chèque' },
]
const libelleMode = (m) => MODES.find((x) => x.valeur === m)?.label ?? '—'

export default function Factures() {
  const toast = useToast()
  const [statut, setStatut] = useState(null)
  const [patientId, setPatientId] = useState('')
  const [recherche, setRecherche] = useState({ type: 'numero', valeur: '' })
  const [detail, setDetail] = useState(null) // { type: 'numero' | 'rendezvous', valeur }
  const [paiement, setPaiement] = useState(null)
  const [emission, setEmission] = useState(false)
  const patients = useRessource(() => api.patients())
  const pMap = useMemo(() => indexer(patients.data), [patients.data])

  // Source : GET /factures/patient/{id} ou GET /factures?statut=
  const factures = useRessource(() => (patientId ? api.facturesPatient(patientId) : api.factures(statut)), [statut, patientId])
  const liste = useMemo(() => [...(factures.data ?? [])]
    .filter((f) => !patientId || !statut || f.statut === statut)
    .sort((a, b) => b.dateEmission.localeCompare(a.dateEmission)), [factures.data, statut, patientId])
  const aEncaisser = liste.filter((f) => f.statut === 'IMPAYEE').reduce((s, f) => s + Number(f.montant), 0)

  async function payer(f) {
    try {
      await api.payer(f.id, paiement.mode)
      toast(`Facture n° ${f.id} encaissée`)
      setPaiement(null)
      factures.recharger()
    } catch (err) { toast(`${err.status || ''} ${err.message}`.trim(), 'erreur') }
  }

  return (
    <>
      <header className="entete entete-actions">
        <div>
          <h1>Factures</h1>
          <p>Une facture est émise automatiquement à la fin de chaque consultation, au tarif de la spécialité. Elle ne peut être payée qu'une fois.</p>
        </div>
        <button className="btn btn-discret" onClick={() => setEmission(true)}>Émettre une facture</button>
      </header>

      <div className="barre-filtres">
        <Filtres label="Statut" options={STATUTS} valeur={statut} onChange={setStatut} />
        <select value={patientId} onChange={(e) => setPatientId(e.target.value)} aria-label="Filtrer par patient">
          <option value="">Tous les patients</option>
          {patients.data?.map((p) => <option key={p.id} value={p.id}>{p.prenom} {p.nom}</option>)}
        </select>
        <form className="reference" onSubmit={(e) => { e.preventDefault(); if (recherche.valeur.trim()) setDetail({ ...recherche, valeur: recherche.valeur.trim() }) }}>
          <select value={recherche.type} onChange={(e) => setRecherche({ ...recherche, type: e.target.value })} aria-label="Type de recherche">
            <option value="numero">N° de facture</option>
            <option value="rendezvous">Réf. du rendez-vous</option>
          </select>
          <input type="search" value={recherche.valeur} onChange={(e) => setRecherche({ ...recherche, valeur: e.target.value })} aria-label="Valeur recherchée" />
          <button className="btn btn-discret" type="submit">Ouvrir</button>
        </form>
      </div>
      {statut !== 'PAYEE' && factures.data && (
        <p className="total">Reste à encaisser <strong className="nombre">{fMontant(aEncaisser)}</strong></p>
      )}

      <Etat {...factures} vide={liste.length === 0}
        messageVide="Aucune facture. Terminez une consultation depuis la page Rendez-vous pour en émettre une.">
        <div className="table-defile">
          <table>
            <thead>
              <tr><th>N°</th><th>Patient</th><th>Émise le</th><th className="droite">Montant</th><th>Statut</th><th>Paiement</th><th><span className="sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {liste.map((f) => (
                <tr key={f.id}>
                  <td className="nombre"><button className="lien" onClick={() => setDetail({ type: 'numero', valeur: f.id })}>{f.id}</button></td>
                  <td>{nomPatient(pMap.get(f.patientId))}</td>
                  <td className="nombre">{fDate(f.dateEmission)}</td>
                  <td className="nombre droite">{fMontant(f.montant)}</td>
                  <td><Statut valeur={f.statut} /></td>
                  <td>{f.statut === 'PAYEE' ? `${libelleMode(f.modePaiement)}, le ${fDate(f.datePaiement)}` : '—'}</td>
                  <td className="actions-ligne">
                    {paiement?.id !== f.id && (
                      <button className="btn btn-petit" onClick={() => setPaiement({ id: f.id, mode: 'ESPECES' })}>Encaisser</button>
                    )}
                    {paiement?.id === f.id && (
                      <span className="confirmer-ligne">
                        <select value={paiement.mode} aria-label="Mode de paiement"
                          onChange={(e) => setPaiement({ ...paiement, mode: e.target.value })}>
                          {MODES.map((m) => <option key={m.valeur} value={m.valeur}>{m.label}</option>)}
                        </select>
                        <button className="btn btn-petit" onClick={() => payer(f)}>Valider</button>
                        <button className="btn btn-petit btn-discret" onClick={() => setPaiement(null)}>Annuler</button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Etat>

      <DetailFacture detail={detail} pMap={pMap} onFermer={() => setDetail(null)} />
      <EmissionFacture ouverte={emission} patients={patients.data ?? []} onFermer={() => setEmission(false)}
        onEmise={(f) => { toast(`Facture n° ${f.id} émise`); setEmission(false); factures.recharger() }} />
    </>
  )
}

// GET /factures/{id} ou GET /factures/rendezvous/{rendezVousId}
function DetailFacture({ detail, pMap, onFermer }) {
  const facture = useRessource(() => {
    if (!detail) return Promise.resolve(null)
    return detail.type === 'numero' ? api.facture(detail.valeur) : api.factureRendezVous(detail.valeur)
  }, [detail])
  const f = facture.data
  return (
    <Modale titre={f ? `Facture n° ${f.id}` : 'Facture'} ouverte={!!detail} onFermer={onFermer}>
      <Etat {...facture}>
        {f && (
          <dl className="fiche">
            <dt>Patient</dt><dd>{nomPatient(pMap.get(f.patientId))}</dd>
            <dt>Rendez-vous</dt><dd className="mono">{f.rendezVousId}</dd>
            <dt>Montant</dt><dd className="nombre">{fMontant(f.montant)}</dd>
            <dt>Statut</dt><dd><Statut valeur={f.statut} /></dd>
            <dt>Émise le</dt><dd>{fDateHeure(f.dateEmission)}</dd>
            <dt>Paiement</dt><dd>{f.statut === 'PAYEE' ? `${libelleMode(f.modePaiement)}, le ${fDateHeure(f.datePaiement)}` : '—'}</dd>
          </dl>
        )}
      </Etat>
    </Modale>
  )
}

// POST /factures : normalement appelé par rendezvous-service ; ici pour montrer la validation et le 409.
function EmissionFacture({ ouverte, patients, onFermer, onEmise }) {
  const [v, setV] = useState({ rendezVousId: '', patientId: '', montant: '' })
  const envoi = useEnvoi()
  const maj = (e) => setV({ ...v, [e.target.name]: e.target.value })
  async function emettre(e) {
    e.preventDefault()
    const { ok, r } = await envoi.envoyer(() => api.emettreFacture({
      rendezVousId: v.rendezVousId.trim(),
      patientId: v.patientId ? Number(v.patientId) : null,
      montant: v.montant === '' ? null : Number(v.montant),
    }))
    if (ok) { setV({ rendezVousId: '', patientId: '', montant: '' }); onEmise(r) }
  }
  return (
    <Modale titre="Émettre une facture" ouverte={ouverte} onFermer={() => { envoi.reinitialiser(); onFermer() }}>
      <p className="discret note">En temps normal, cette facture est émise par rendezvous-service quand une consultation est terminée. Une seule facture est possible par rendez-vous.</p>
      <form onSubmit={emettre} noValidate>
        <Champ label="Référence du rendez-vous" nom="rendezVousId" value={v.rendezVousId} onChange={maj} erreurs={envoi.erreurs} />
        <Champ label="Patient" nom="patientId" erreurs={envoi.erreurs}>
          <select id="champ-patientId" name="patientId" value={v.patientId} onChange={maj}>
            <option value="">Choisir un patient</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.prenom} {p.nom}</option>)}
          </select>
        </Champ>
        <Champ label="Montant (DT)" nom="montant" type="number" step="0.001" value={v.montant} onChange={maj} erreurs={envoi.erreurs} />
        <MessageFormulaire message={envoi.message} />
        <div className="modale-pied">
          <button type="button" className="btn btn-discret" onClick={onFermer}>Fermer</button>
          <button className="btn" disabled={envoi.envoi}>Émettre la facture</button>
        </div>
      </form>
    </Modale>
  )
}
