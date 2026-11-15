// Le back renvoie des LocalDateTime sans fuseau ("2026-11-16T09:00:00") :
// new Date() les lit comme heure locale, ce qui est exactement ce qu'on veut.
const jour = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const jourCourt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
const heure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })
const dateSimple = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const argent = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })

export const fJour = (s) => jour.format(new Date(s))
export const fJourCourt = (s) => jourCourt.format(new Date(s))
export const fHeure = (s) => heure.format(new Date(s))
export const fDate = (s) => (s ? dateSimple.format(new Date(s)) : '—')
export const fMontant = (n) => argent.format(Number(n)) + ' DT'
export const nomMedecin = (m) => (m ? `Dr ${m.prenom} ${m.nom}` : 'Médecin inconnu')
export const nomPatient = (p) => (p ? `${p.prenom} ${p.nom}` : 'Patient inconnu')

// Regroupe une liste par jour (clé AAAA-MM-JJ), dans l'ordre chronologique.
export function parJour(liste, champ) {
  const groupes = new Map()
  for (const x of [...liste].sort((a, b) => a[champ].localeCompare(b[champ]))) {
    const cle = x[champ].slice(0, 10)
    if (!groupes.has(cle)) groupes.set(cle, [])
    groupes.get(cle).push(x)
  }
  return [...groupes.entries()]
}
const dateHeure = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const fDateHeure = (s) => (s ? dateHeure.format(new Date(s)) : '—')
// Valeur pour <input type="datetime-local"> à partir d'une date JS.
export function versSaisie(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
