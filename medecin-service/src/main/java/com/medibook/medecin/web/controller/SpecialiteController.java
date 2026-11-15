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
import org.springframework.web.bind.annotation.RestController;

import com.medibook.medecin.exceptions.BusinessRuleException;
import com.medibook.medecin.exceptions.NoSuchElementFoundException;
import com.medibook.medecin.exceptions.ResourceAlreadyExistsException;
import com.medibook.medecin.model.Specialite;
import com.medibook.medecin.repositories.MedecinRepository;
import com.medibook.medecin.repositories.SpecialiteRepository;
import com.medibook.medecin.web.dto.SpecialiteRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/specialites")
@RequiredArgsConstructor
@Tag(name = "Spécialités", description = "Gestion des spécialités médicales et de leurs tarifs")
public class SpecialiteController {

    private final SpecialiteRepository specialiteRepo;
    private final MedecinRepository medecinRepo;

    @Operation(summary = "Lister toutes les spécialités")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Liste des spécialités")
    })
    @GetMapping
    public List<Specialite> lister() {
        return specialiteRepo.findAll();
    }

    @Operation(summary = "Récupérer une spécialité par son id")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Spécialité trouvée"),
        @ApiResponse(responseCode = "404", description = "Spécialité introuvable", content = @Content)
    })
    @GetMapping("/{id}")
    public Specialite afficher(@PathVariable Long id) {
        return specialiteRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementFoundException("Spécialité introuvable avec l'id " + id));
    }

    @Operation(summary = "Ajouter une spécialité")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Spécialité créée"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "409", description = "Spécialité déjà existante", content = @Content)
    })
    @PostMapping
    public ResponseEntity<Specialite> ajouter(@Valid @RequestBody SpecialiteRequest request) {
        if (specialiteRepo.existsByNomIgnoreCase(request.nom())) {
            throw new ResourceAlreadyExistsException("La spécialité " + request.nom() + " existe déjà");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(specialiteRepo.save(request.toSpecialite()));
    }

    @Operation(summary = "Modifier une spécialité")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Spécialité modifiée"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "404", description = "Spécialité introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Nom de spécialité déjà utilisé", content = @Content)
    })
    @PutMapping("/{id}")
    public Specialite modifier(@PathVariable Long id, @Valid @RequestBody SpecialiteRequest request) {
        Specialite existante = afficher(id);
        boolean nomChange = !existante.getNom().equalsIgnoreCase(request.nom());
        if (nomChange && specialiteRepo.existsByNomIgnoreCase(request.nom())) {
            throw new ResourceAlreadyExistsException("La spécialité " + request.nom() + " existe déjà");
        }
        Specialite specialite = request.toSpecialite();
        specialite.setId(id);
        return specialiteRepo.save(specialite);
    }

    @Operation(summary = "Supprimer une spécialité",
               description = "Refusé si des médecins sont rattachés à cette spécialité")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Spécialité supprimée", content = @Content),
        @ApiResponse(responseCode = "404", description = "Spécialité introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Des médecins sont rattachés à cette spécialité", content = @Content)
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        afficher(id);
        if (medecinRepo.existsBySpecialiteId(id)) {
            throw new BusinessRuleException("Impossible de supprimer : des médecins sont rattachés à cette spécialité");
        }
        specialiteRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}