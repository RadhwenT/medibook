import { useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import { useRessource } from '../hooks.js'
import { Etat, useToast } from '../ui.jsx'
import { fJour, fHeure, fMontant, nomMedecin, nomPatient, parJour } from '../format.js'

export default function PrendreRendezVous({ params }) {
  const toast = useToast()
  const patients = useRessource(() => api.patients())
  const medecins = useRessource(() => api.medecins())
  const [patientId, setPatientId] = useState('')
  const [recherche, setRecherche] = useState('')
  const [medecinId, setMedecinId] = useState(params.get('medecin') ?? '')
  const [creneau, setCreneau] = useState(null)
  const [motif, setMotif] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [confirme, setConfirme] = useState(null)

  const creneaux = useRessource(
    () => (medecinId ? api.creneaux(medecinId, true) : Promise.resolve([])),
    [medecinId],
  )
  useEffect(() => setCreneau(null), [medecinId])

  const futurs = useMemo(
    () => (creneaux.data ?? []).filter((c) => new Date(c.debut) > new Date()),
    [creneaux.data],
  )
  const patientsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return (patients.data ?? []).filter((p) =>
      !q || `${p.prenom} ${p.nom} ${p.cin}`.toLowerCase().includes(q))
  }, [patients.data, recherche])

  const patient = patients.data?.find((p) => String(p.id) === String(patientId))
  const medecin = medecins.data?.find((m) => String(m.id) === String(medecinId))
  const pret = patient && creneau

  async function confirmer(e) {
    e.preventDefault()
    setEnvoi(true)
    try {
      const rdv = await api.prendreRendezVous({ patientId: Number(patientId), creneauId: creneau.id, motif: motif.trim() || null })
      setConfirme({ rdv, patient, medecin, creneau })
      toast('Rendez-vous planifié')
    } catch (err) {
      toast(`${err.status || ''} ${err.message}`.trim(), 'erreur')
      creneaux.recharger()
    } finally {
      setEnvoi(false)
    }
  }

  function recommencer() {
    setConfirme(null); setCreneau(null); setMotif(''); creneaux.recharger()
  }

  if (confirme) {
    return (
      <section className="confirmation">
        <h1>Rendez-vous planifié</h1>
        <p className="confirmation-quand">{fJour(confirme.creneau.debut)}, {fHeure(confirme.creneau.debut)}</p>
        <dl>
          <dt>Patient</dt><dd>{nomPatient(confirme.patient)}</dd>
          <dt>Médecin</dt><dd>{nomMedecin(confirme.medecin)}, {confirme.medecin?.specialite?.nom}</dd>
          <dt>Motif</dt><dd>{confirme.rdv.motif || 'Non précisé'}</dd>
          <dt>Référence</dt><dd className="mono">{confirme.rdv.id}</dd>
        </dl>
        <div className="actions">
          <a className="btn" href="#/rendezvous">Voir les rendez-vous</a>
          <button className="btn btn-discret" onClick={recommencer}>Prendre un autre rendez-vous</button>
        </div>
      </section>
    )
  }

  return (
    <form onSubmit={confirmer}>
      <header className="entete">
        <h1>Prendre un rendez-vous</h1>
        <p>À la confirmation, rendezvous-service vérifie le patient, puis réserve le créneau auprès de medecin-service (OpenFeign).</p>
      </header>

      <div className="etapes">
        <fieldset className="etape">
          <legend><span className="num">1</span>Patient</legend>
          <Etat {...patients} vide={patients.data?.length === 0} messageVide="Aucun patient enregistré.">
            <input type="search" placeholder="Nom, prénom ou CIN" value={recherche}
              onChange={(e) => setRecherche(e.target.value)} aria-label="Rechercher un patient" />
            <div className="liste-choix" role="radiogroup" aria-label="Patient">
              {patientsFiltres.map((p) => (
                <label key={p.id} className="choix">
                  <input type="radio" name="patient" value={p.id}
                    checked={String(p.id) === String(patientId)} onChange={() => setPatientId(p.id)} />
                  <span>{p.prenom} {p.nom}</span>
                  <span className="discret mono">{p.cin}</span>
                </label>
              ))}
              {patientsFiltres.length === 0 && <p className="etat">Aucun patient ne correspond.</p>}
            </div>
          </Etat>
        </fieldset>

        <fieldset className="etape">
          <legend><span className="num">2</span>Médecin</legend>
          <Etat {...medecins}>
            <div className="liste-choix" role="radiogroup" aria-label="Médecin">
              {medecins.data?.map((m) => (
                <label key={m.id} className="choix">
                  <input type="radio" name="medecin" value={m.id}
                    checked={String(m.id) === String(medecinId)} onChange={() => setMedecinId(String(m.id))} />
                  <span>Dr {m.prenom} {m.nom}</span>
                  <span className="discret">{m.specialite?.nom}</span>
                </label>
              ))}
            </div>
          </Etat>
        </fieldset>
      </div>

      <fieldset className="etape agenda-etape">
        <legend><span className="num">3</span>Créneau
          {medecin && <span className="legende-detail">{nomMedecin(medecin)}, {fMontant(medecin.specialite?.tarif)}</span>}
        </legend>
        {!medecinId ? (
          <p className="etat">Choisissez un médecin pour afficher ses créneaux libres.</p>
        ) : (
          <Etat {...creneaux} vide={futurs.length === 0}
            messageVide="Ce médecin n'a plus de créneau libre. Choisissez un autre médecin.">
            <div className="agenda">
              {parJour(futurs, 'debut').map(([cle, liste]) => (
                <div key={cle} className="agenda-jour">
                  <h3>{fJour(liste[0].debut)}</h3>
                  <div className="agenda-heures" role="radiogroup" aria-label={fJour(liste[0].debut)}>
                    {liste.map((c) => (
                      <label key={c.id} className="heure">
                        <input type="radio" name="creneau" checked={creneau?.id === c.id}
                          onChange={() => setCreneau(c)} />
                        <span>{fHeure(c.debut)}<small>{fHeure(c.fin)}</small></span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Etat>
        )}
      </fieldset>

      <fieldset className="etape">
        <legend><span className="num">4</span>Motif<span className="legende-detail">facultatif</span></legend>
        <input type="text" value={motif} onChange={(e) => setMotif(e.target.value)} maxLength={255}
          placeholder="Par exemple : contrôle annuel, douleurs thoraciques" aria-label="Motif de la consultation" />
      </fieldset>

      <div className="recap">
        <p>
          {pret
            ? <>{nomPatient(patient)} chez {nomMedecin(medecin)}, {fJour(creneau.debut)} à {fHeure(creneau.debut)}</>
            : 'Choisissez un patient et un créneau.'}
        </p>
        <button className="btn" type="submit" disabled={!pret || envoi}>
          {envoi ? 'Réservation…' : 'Confirmer le rendez-vous'}
        </button>
      </div>
    </form>
  )
}
