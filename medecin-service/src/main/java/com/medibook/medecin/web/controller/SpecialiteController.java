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

import io.swagger.v3.oas.annotations.Operation;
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
    @GetMapping
    public List<Specialite> lister() {
        return specialiteRepo.findAll();
    }

    @Operation(summary = "Récupérer une spécialité par son id")
    @GetMapping("/{id}")
    public Specialite afficher(@PathVariable Long id) {
        return specialiteRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementFoundException("Spécialité introuvable avec l'id " + id));
    }

    @Operation(summary = "Ajouter une spécialité")
    @PostMapping
    public ResponseEntity<Specialite> ajouter(@Valid @RequestBody Specialite specialite) {
        if (specialiteRepo.existsByNomIgnoreCase(specialite.getNom())) {
            throw new ResourceAlreadyExistsException("La spécialité " + specialite.getNom() + " existe déjà");
        }
        specialite.setId(null);
        return ResponseEntity.status(HttpStatus.CREATED).body(specialiteRepo.save(specialite));
    }

    @Operation(summary = "Modifier une spécialité")
    @PutMapping("/{id}")
    public Specialite modifier(@PathVariable Long id, @Valid @RequestBody Specialite specialite) {
        Specialite existante = afficher(id);
        boolean nomChange = !existante.getNom().equalsIgnoreCase(specialite.getNom());
        if (nomChange && specialiteRepo.existsByNomIgnoreCase(specialite.getNom())) {
            throw new ResourceAlreadyExistsException("La spécialité " + specialite.getNom() + " existe déjà");
        }
        specialite.setId(id);
        return specialiteRepo.save(specialite);
    }

    @Operation(summary = "Supprimer une spécialité",
               description = "Refusé si des médecins sont rattachés à cette spécialité")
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