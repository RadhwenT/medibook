package com.medibook.medecin.web.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.medibook.medecin.exceptions.BusinessRuleException;
import com.medibook.medecin.exceptions.NoSuchElementFoundException;
import com.medibook.medecin.model.Medecin;
import com.medibook.medecin.model.Specialite;
import com.medibook.medecin.repositories.CreneauRepository;
import com.medibook.medecin.repositories.MedecinRepository;
import com.medibook.medecin.repositories.SpecialiteRepository;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/medecins")
@RequiredArgsConstructor
@Tag(name = "Médecins", description = "Gestion des médecins")
public class MedecinController {

    private final MedecinRepository medecinRepo;
    private final SpecialiteRepository specialiteRepo;
    private final CreneauRepository creneauRepo;

    @Operation(summary = "Lister les médecins",
               description = "Filtre optionnel par spécialité : /medecins?specialiteId=1")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Liste des médecins (filtrée si specialiteId est fourni)")
    })
    @GetMapping
    public List<Medecin> lister(@RequestParam(required = false) Long specialiteId) {
        if (specialiteId == null) {
            return medecinRepo.findAll();
        }
        return medecinRepo.findBySpecialiteId(specialiteId);
    }

    @Operation(summary = "Récupérer un médecin par son id")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Médecin trouvé"),
        @ApiResponse(responseCode = "404", description = "Médecin introuvable", content = @Content)
    })
    @GetMapping("/{id}")
    public Medecin afficher(@PathVariable Long id) {
        return medecinRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementFoundException("Médecin introuvable avec l'id " + id));
    }

    @Operation(summary = "Rechercher des médecins par nom")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Médecins dont le nom contient le texte recherché")
    })
    @GetMapping("/recherche")
    public List<Medecin> rechercher(@RequestParam String nom) {
        return medecinRepo.findByNomContainingIgnoreCase(nom);
    }

    @Operation(summary = "Ajouter un médecin",
               description = "La spécialité est indiquée par son id : \"specialite\": {\"id\": 1}")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Médecin créé"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "404", description = "Spécialité introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Id de la spécialité manquant", content = @Content)
    })
    @PostMapping
    public ResponseEntity<Medecin> ajouter(@Valid @RequestBody Medecin medecin) {
        medecin.setSpecialite(chargerSpecialite(medecin.getSpecialite()));
        medecin.setId(null);
        return ResponseEntity.status(HttpStatus.CREATED).body(medecinRepo.save(medecin));
    }

    @Operation(summary = "Modifier un médecin")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Médecin modifié"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "404", description = "Médecin ou spécialité introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Id de la spécialité manquant", content = @Content)
    })
    @PutMapping("/{id}")
    public Medecin modifier(@PathVariable Long id, @Valid @RequestBody Medecin medecin) {
        afficher(id);
        medecin.setSpecialite(chargerSpecialite(medecin.getSpecialite()));
        medecin.setId(id);
        return medecinRepo.save(medecin);
    }

    @Operation(summary = "Supprimer un médecin",
               description = "Refusé si le médecin possède des créneaux")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Médecin supprimé", content = @Content),
        @ApiResponse(responseCode = "404", description = "Médecin introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Le médecin possède des créneaux", content = @Content)
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        afficher(id);
        if (creneauRepo.existsByMedecinId(id)) {
            throw new BusinessRuleException("Impossible de supprimer : ce médecin possède des créneaux");
        }
        medecinRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Recharge la spécialité complète depuis la base à partir de l'id reçu dans le JSON
    private Specialite chargerSpecialite(Specialite specialiteRecue) {
        Long specialiteId = specialiteRecue.getId();
        if (specialiteId == null) {
            throw new BusinessRuleException("L'id de la spécialité est obligatoire");
        }
        return specialiteRepo.findById(specialiteId)
                .orElseThrow(() -> new NoSuchElementFoundException("Spécialité introuvable avec l'id " + specialiteId));
    }
}