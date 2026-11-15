package com.medibook.rendezvous.web.controller;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.medibook.rendezvous.clients.FacturationClient;
import com.medibook.rendezvous.clients.MedecinClient;
import com.medibook.rendezvous.clients.PatientClient;
import com.medibook.rendezvous.clients.dto.CreneauDto;
import com.medibook.rendezvous.clients.dto.FactureRequest;
import com.medibook.rendezvous.exceptions.BusinessRuleException;
import com.medibook.rendezvous.exceptions.NoSuchElementFoundException;
import com.medibook.rendezvous.model.RendezVous;
import com.medibook.rendezvous.model.StatutRendezVous;
import com.medibook.rendezvous.repositories.RendezVousRepository;
import com.medibook.rendezvous.web.dto.PrendreRendezVousRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/rendezvous")
@RequiredArgsConstructor
@Tag(name = "Rendez-vous", description = "Prise, annulation et suivi des rendez-vous")
public class RendezVousController {

    private static final int DELAI_ANNULATION_HEURES = 24;

    private final RendezVousRepository repo;
    private final PatientClient patientClient;
    private final MedecinClient medecinClient;
    private final FacturationClient facturationClient;

    @Operation(summary = "Lister les rendez-vous",
               description = "Filtre optionnel par statut : /rendezvous?statut=PLANIFIE")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Liste des rendez-vous"),
        @ApiResponse(responseCode = "400", description = "Statut inconnu", content = @Content)
    })
    @GetMapping
    public List<RendezVous> lister(@RequestParam(required = false) StatutRendezVous statut) {
        if (statut == null) {
            return repo.findAll();
        }
        return repo.findByStatut(statut);
    }

    @Operation(summary = "Récupérer un rendez-vous par son id")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous trouvé"),
        @ApiResponse(responseCode = "404", description = "Rendez-vous introuvable", content = @Content)
    })
    @GetMapping("/{id}")
    public RendezVous afficher(@PathVariable String id) {
        return trouver(id);
    }

    @Operation(summary = "Historique des rendez-vous d'un patient", description = "Du plus récent au plus ancien")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous du patient")
    })
    @GetMapping("/patient/{patientId}")
    public List<RendezVous> parPatient(@PathVariable Long patientId) {
        return repo.findByPatientIdOrderByDateHeureDesc(patientId);
    }

    @Operation(summary = "Planning d'un médecin", description = "Du plus proche au plus lointain")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous du médecin")
    })
    @GetMapping("/medecin/{medecinId}")
    public List<RendezVous> parMedecin(@PathVariable Long medecinId) {
        return repo.findByMedecinIdOrderByDateHeureAsc(medecinId);
    }

    @Operation(summary = "Prendre un rendez-vous",
               description = "Vérifie le patient, réserve le créneau dans medecin-service ; "
                           + "le médecin et la date sont repris du créneau")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Rendez-vous planifié"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "404", description = "Patient ou créneau introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Créneau indisponible ou passé", content = @Content),
        @ApiResponse(responseCode = "503", description = "Un service est indisponible", content = @Content)
    })
    @PostMapping
    public ResponseEntity<RendezVous> prendre(@Valid @RequestBody PrendreRendezVousRequest request) {
        // 1. Le patient existe-t-il ? (404 transmis par patient-service sinon)
        patientClient.trouverPatient(request.patientId());

        // 2. Le créneau existe-t-il, est-il libre et dans le futur ?
        CreneauDto creneau = medecinClient.trouverCreneau(request.creneauId());
        if (!creneau.disponible()) {
            throw new BusinessRuleException("Ce créneau n'est plus disponible");
        }
        if (creneau.debut().isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("Ce créneau est déjà passé");
        }

        // 3. Réserver le créneau (409 si quelqu'un l'a pris entre-temps)
        medecinClient.reserverCreneau(creneau.id());

        // 4. Enregistrer le rendez-vous avec les informations du créneau
        RendezVous rdv = RendezVous.builder()
                .patientId(request.patientId())
                .creneauId(creneau.id())
                .medecinId(creneau.medecin().id())
                .dateHeure(creneau.debut())
                .motif(request.motif())
                .statut(StatutRendezVous.PLANIFIE)
                .dateCreation(LocalDateTime.now())
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(repo.save(rdv));
    }

    @Operation(summary = "Annuler un rendez-vous",
               description = "Au plus tard 24 h avant ; libère le créneau dans medecin-service")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous annulé"),
        @ApiResponse(responseCode = "404", description = "Rendez-vous introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Rendez-vous non planifié ou moins de 24 h avant", content = @Content),
        @ApiResponse(responseCode = "503", description = "medecin-service indisponible", content = @Content)
    })
    @PutMapping("/{id}/annuler")
    public RendezVous annuler(@PathVariable String id) {
        RendezVous rdv = trouver(id);
        verifierPlanifie(rdv);
        LocalDateTime limite = rdv.getDateHeure().minusHours(DELAI_ANNULATION_HEURES);
        if (LocalDateTime.now().isAfter(limite)) {
            throw new BusinessRuleException("Annulation impossible moins de "
                    + DELAI_ANNULATION_HEURES + " h avant le rendez-vous");
        }
        medecinClient.libererCreneau(rdv.getCreneauId());
        rdv.setStatut(StatutRendezVous.ANNULE);
        return repo.save(rdv);
    }

    @Operation(summary = "Terminer un rendez-vous",
               description = "Émet automatiquement la facture au tarif de la spécialité du médecin")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous terminé et facture émise"),
        @ApiResponse(responseCode = "404", description = "Rendez-vous introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Rendez-vous non planifié ou déjà facturé", content = @Content),
        @ApiResponse(responseCode = "503", description = "medecin-service ou facturation-service indisponible", content = @Content)
    })
    @PutMapping("/{id}/terminer")
    public RendezVous terminer(@PathVariable String id) {
        RendezVous rdv = trouver(id);
        verifierPlanifie(rdv);

        // 1. Le tarif : créneau -> médecin -> spécialité
        CreneauDto creneau = medecinClient.trouverCreneau(rdv.getCreneauId());
        BigDecimal tarif = creneau.medecin().specialite().tarif();

        // 2. Émettre la facture AVANT de changer le statut
        facturationClient.emettreFacture(new FactureRequest(rdv.getId(), rdv.getPatientId(), tarif));

        // 3. Le rendez-vous est terminé
        rdv.setStatut(StatutRendezVous.TERMINE);
        return repo.save(rdv);
    }

    private RendezVous trouver(String id) {
        return repo.findById(id)
                .orElseThrow(() -> new NoSuchElementFoundException("Rendez-vous introuvable avec l'id " + id));
    }

    private void verifierPlanifie(RendezVous rdv) {
        if (rdv.getStatut() != StatutRendezVous.PLANIFIE) {
            throw new BusinessRuleException("Action impossible : le rendez-vous est " + rdv.getStatut());
        }
    }
}