package com.medibook.rendezvous.web.controller;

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

import com.medibook.rendezvous.exceptions.BusinessRuleException;
import com.medibook.rendezvous.exceptions.NoSuchElementFoundException;
import com.medibook.rendezvous.model.RendezVous;
import com.medibook.rendezvous.model.StatutRendezVous;
import com.medibook.rendezvous.repositories.RendezVousRepository;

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

    @Operation(summary = "Historique des rendez-vous d'un patient",
               description = "Du plus récent au plus ancien")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous du patient")
    })
    @GetMapping("/patient/{patientId}")
    public List<RendezVous> parPatient(@PathVariable Long patientId) {
        return repo.findByPatientIdOrderByDateHeureDesc(patientId);
    }

    @Operation(summary = "Planning d'un médecin",
               description = "Du plus proche au plus lointain")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous du médecin")
    })
    @GetMapping("/medecin/{medecinId}")
    public List<RendezVous> parMedecin(@PathVariable Long medecinId) {
        return repo.findByMedecinIdOrderByDateHeureAsc(medecinId);
    }

    @Operation(summary = "Prendre un rendez-vous",
               description = "Refusé si le créneau a déjà un rendez-vous planifié")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Rendez-vous planifié"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "409", description = "Créneau déjà pris", content = @Content)
    })
    @PostMapping
    public ResponseEntity<RendezVous> prendre(@Valid @RequestBody RendezVous rdv) {
        if (repo.existsByCreneauIdAndStatut(rdv.getCreneauId(), StatutRendezVous.PLANIFIE)) {
            throw new BusinessRuleException("Ce créneau a déjà un rendez-vous planifié");
        }
        rdv.setId(null);
        rdv.setStatut(StatutRendezVous.PLANIFIE);
        rdv.setDateCreation(LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(repo.save(rdv));
    }

    @Operation(summary = "Annuler un rendez-vous",
               description = "Possible uniquement pour un rendez-vous planifié, au plus tard 24 h avant")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous annulé"),
        @ApiResponse(responseCode = "404", description = "Rendez-vous introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Rendez-vous non planifié ou moins de 24 h avant", content = @Content)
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
        rdv.setStatut(StatutRendezVous.ANNULE);
        return repo.save(rdv);
    }

    @Operation(summary = "Terminer un rendez-vous",
               description = "Marque la consultation comme effectuée (déclenchera la facture plus tard)")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Rendez-vous terminé"),
        @ApiResponse(responseCode = "404", description = "Rendez-vous introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Rendez-vous non planifié", content = @Content)
    })
    @PutMapping("/{id}/terminer")
    public RendezVous terminer(@PathVariable String id) {
        RendezVous rdv = trouver(id);
        verifierPlanifie(rdv);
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