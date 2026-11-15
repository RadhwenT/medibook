package com.medibook.facturation.web.controller;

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

import com.medibook.facturation.exceptions.BusinessRuleException;
import com.medibook.facturation.exceptions.NoSuchElementFoundException;
import com.medibook.facturation.exceptions.ResourceAlreadyExistsException;
import com.medibook.facturation.model.Facture;
import com.medibook.facturation.model.ModePaiement;
import com.medibook.facturation.model.StatutFacture;
import com.medibook.facturation.repositories.FactureRepository;
import com.medibook.facturation.web.dto.EmettreFactureRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/factures")
@RequiredArgsConstructor
@Tag(name = "Factures", description = "Émission et paiement des factures de consultation")
public class FactureController {

    private final FactureRepository repo;

    @Operation(summary = "Lister les factures",
               description = "Filtre optionnel par statut : /factures?statut=IMPAYEE")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Liste des factures"),
        @ApiResponse(responseCode = "400", description = "Statut inconnu", content = @Content)
    })
    @GetMapping
    public List<Facture> lister(@RequestParam(required = false) StatutFacture statut) {
        if (statut == null) {
            return repo.findAll();
        }
        return repo.findByStatut(statut);
    }

    @Operation(summary = "Récupérer une facture par son id")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Facture trouvée"),
        @ApiResponse(responseCode = "404", description = "Facture introuvable", content = @Content)
    })
    @GetMapping("/{id}")
    public Facture afficher(@PathVariable Long id) {
        return trouver(id);
    }

    @Operation(summary = "Récupérer la facture d'un rendez-vous")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Facture trouvée"),
        @ApiResponse(responseCode = "404", description = "Aucune facture pour ce rendez-vous", content = @Content)
    })
    @GetMapping("/rendezvous/{rendezVousId}")
    public Facture parRendezVous(@PathVariable String rendezVousId) {
        return repo.findByRendezVousId(rendezVousId)
                .orElseThrow(() -> new NoSuchElementFoundException("Aucune facture pour le rendez-vous " + rendezVousId));
    }

    @Operation(summary = "Factures d'un patient", description = "De la plus récente à la plus ancienne")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Factures du patient")
    })
    @GetMapping("/patient/{patientId}")
    public List<Facture> parPatient(@PathVariable Long patientId) {
        return repo.findByPatientIdOrderByDateEmissionDesc(patientId);
    }

    @Operation(summary = "Émettre une facture",
               description = "Une seule facture par rendez-vous ; appelé automatiquement par rendezvous-service à la fin d'une consultation")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Facture émise"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "409", description = "Ce rendez-vous a déjà une facture", content = @Content)
    })
    @PostMapping
    public ResponseEntity<Facture> emettre(@Valid @RequestBody EmettreFactureRequest request) {
        if (repo.existsByRendezVousId(request.rendezVousId())) {
            throw new ResourceAlreadyExistsException("Le rendez-vous " + request.rendezVousId() + " a déjà une facture");
        }
        Facture facture = request.toFacture();
        facture.setStatut(StatutFacture.IMPAYEE);
        facture.setDateEmission(LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(repo.save(facture));
    }

    @Operation(summary = "Payer une facture", description = "Mode de paiement : ESPECES, CARTE ou CHEQUE")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Facture payée"),
        @ApiResponse(responseCode = "400", description = "Mode de paiement manquant ou inconnu", content = @Content),
        @ApiResponse(responseCode = "404", description = "Facture introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Facture déjà payée", content = @Content)
    })
    @PutMapping("/{id}/payer")
    public Facture payer(@PathVariable Long id, @RequestParam ModePaiement mode) {
        Facture facture = trouver(id);
        if (facture.getStatut() == StatutFacture.PAYEE) {
            throw new BusinessRuleException("Cette facture est déjà payée");
        }
        facture.setStatut(StatutFacture.PAYEE);
        facture.setModePaiement(mode);
        facture.setDatePaiement(LocalDateTime.now());
        return repo.save(facture);
    }

    private Facture trouver(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new NoSuchElementFoundException("Facture introuvable avec l'id " + id));
    }
}