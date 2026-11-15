package com.medibook.patient.web.controller;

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

import com.medibook.patient.exceptions.NoSuchElementFoundException;
import com.medibook.patient.exceptions.ResourceAlreadyExistsException;
import com.medibook.patient.model.Patient;
import com.medibook.patient.repositories.PatientRepository;
import com.medibook.patient.web.dto.PatientRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/patients")
@RequiredArgsConstructor
@Tag(name = "Patients", description = "Gestion des patients")
public class PatientController {

    private final PatientRepository repo;

    @Operation(summary = "Lister tous les patients")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Liste des patients")
    })
    @GetMapping
    public List<Patient> lister() {
        return repo.findAll();
    }

    @Operation(summary = "Récupérer un patient par son id")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Patient trouvé"),
        @ApiResponse(responseCode = "404", description = "Patient introuvable", content = @Content)
    })
    @GetMapping("/{id}")
    public Patient afficher(@PathVariable Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new NoSuchElementFoundException("Patient introuvable avec l'id " + id));
    }

    @Operation(summary = "Récupérer un patient par son CIN")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Patient trouvé"),
        @ApiResponse(responseCode = "404", description = "Aucun patient avec ce CIN", content = @Content)
    })
    @GetMapping("/cin/{cin}")
    public Patient afficherParCin(@PathVariable String cin) {
        return repo.findByCin(cin)
                .orElseThrow(() -> new NoSuchElementFoundException("Aucun patient avec le CIN " + cin));
    }

    @Operation(summary = "Rechercher des patients par nom",
               description = "Recherche partielle, insensible à la casse")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Patients dont le nom contient le texte recherché")
    })
    @GetMapping("/recherche")
    public List<Patient> rechercher(@RequestParam String nom) {
        return repo.findByNomContainingIgnoreCase(nom);
    }

    @Operation(summary = "Ajouter un patient")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Patient créé"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "409", description = "CIN déjà utilisé", content = @Content)
    })
    @PostMapping
    public ResponseEntity<Patient> ajouter(@Valid @RequestBody PatientRequest request) {
        if (repo.existsByCin(request.cin())) {
            throw new ResourceAlreadyExistsException("Un patient avec le CIN " + request.cin() + " existe déjà");
        }
        Patient enregistre = repo.save(request.toPatient());
        return ResponseEntity.status(HttpStatus.CREATED).body(enregistre);
    }

    @Operation(summary = "Modifier un patient")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Patient modifié"),
        @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content),
        @ApiResponse(responseCode = "404", description = "Patient introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "CIN déjà utilisé par un autre patient", content = @Content)
    })
    @PutMapping("/{id}")
    public Patient modifier(@PathVariable Long id, @Valid @RequestBody PatientRequest request) {
        if (!repo.existsById(id)) {
            throw new NoSuchElementFoundException("Patient introuvable avec l'id " + id);
        }
        repo.findByCin(request.cin())
                .filter(autre -> !autre.getId().equals(id))
                .ifPresent(autre -> {
                    throw new ResourceAlreadyExistsException("Le CIN " + request.cin() + " appartient déjà à un autre patient");
                });
        Patient patient = request.toPatient();
        patient.setId(id);
        return repo.save(patient);
    }

    @Operation(summary = "Supprimer un patient")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Patient supprimé", content = @Content),
        @ApiResponse(responseCode = "404", description = "Patient introuvable", content = @Content)
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        if (!repo.existsById(id)) {
            throw new NoSuchElementFoundException("Patient introuvable avec l'id " + id);
        }
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}