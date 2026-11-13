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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.medibook.medecin.exceptions.BusinessRuleException;
import com.medibook.medecin.exceptions.NoSuchElementFoundException;
import com.medibook.medecin.model.Creneau;
import com.medibook.medecin.model.Medecin;
import com.medibook.medecin.repositories.CreneauRepository;
import com.medibook.medecin.repositories.MedecinRepository;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@Tag(name = "Créneaux", description = "Créneaux de consultation des médecins")
public class CreneauController {

    private final CreneauRepository creneauRepo;
    private final MedecinRepository medecinRepo;

    @Operation(summary = "Ajouter un créneau à un médecin",
               description = "Refusé s'il chevauche un créneau existant du même médecin")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Créneau créé"),
        @ApiResponse(responseCode = "400", description = "Données invalides (date passée, fin avant début...)", content = @Content),
        @ApiResponse(responseCode = "404", description = "Médecin introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Chevauchement avec un créneau existant", content = @Content)
    })
    @PostMapping("/medecins/{medecinId}/creneaux")
    public ResponseEntity<Creneau> ajouter(@PathVariable Long medecinId, @Valid @RequestBody Creneau creneau) {
        Medecin medecin = medecinRepo.findById(medecinId)
                .orElseThrow(() -> new NoSuchElementFoundException("Médecin introuvable avec l'id " + medecinId));

        boolean chevauche = creneauRepo.existsByMedecinIdAndDebutBeforeAndFinAfter(
                medecinId, creneau.getFin(), creneau.getDebut());
        if (chevauche) {
            throw new BusinessRuleException("Ce créneau chevauche un créneau existant du médecin");
        }

        creneau.setId(null);
        creneau.setMedecin(medecin);
        creneau.setDisponible(true);
        return ResponseEntity.status(HttpStatus.CREATED).body(creneauRepo.save(creneau));
    }

    @Operation(summary = "Lister les créneaux d'un médecin",
               description = "?disponibles=true pour n'afficher que les créneaux libres")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Liste des créneaux, triés par heure de début"),
        @ApiResponse(responseCode = "404", description = "Médecin introuvable", content = @Content)
    })
    @GetMapping("/medecins/{medecinId}/creneaux")
    public List<Creneau> lister(@PathVariable Long medecinId,
                                @RequestParam(defaultValue = "false") boolean disponibles) {
        if (!medecinRepo.existsById(medecinId)) {
            throw new NoSuchElementFoundException("Médecin introuvable avec l'id " + medecinId);
        }
        if (disponibles) {
            return creneauRepo.findByMedecinIdAndDisponibleTrueOrderByDebutAsc(medecinId);
        }
        return creneauRepo.findByMedecinIdOrderByDebutAsc(medecinId);
    }

    @Operation(summary = "Récupérer un créneau par son id")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Créneau trouvé"),
        @ApiResponse(responseCode = "404", description = "Créneau introuvable", content = @Content)
    })
    @GetMapping("/creneaux/{id}")
    public Creneau afficher(@PathVariable Long id) {
        return creneauRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementFoundException("Créneau introuvable avec l'id " + id));
    }

    @Operation(summary = "Réserver un créneau",
               description = "Sera appelé par rendezvous-service lors d'une prise de rendez-vous")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Créneau réservé"),
        @ApiResponse(responseCode = "404", description = "Créneau introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Créneau déjà réservé", content = @Content)
    })
    @PutMapping("/creneaux/{id}/reserver")
    public Creneau reserver(@PathVariable Long id) {
        Creneau creneau = afficher(id);
        if (!creneau.isDisponible()) {
            throw new BusinessRuleException("Ce créneau est déjà réservé");
        }
        creneau.setDisponible(false);
        return creneauRepo.save(creneau);
    }

    @Operation(summary = "Libérer un créneau",
               description = "Sera appelé par rendezvous-service lors d'une annulation")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Créneau libéré"),
        @ApiResponse(responseCode = "404", description = "Créneau introuvable", content = @Content)
    })
    @PutMapping("/creneaux/{id}/liberer")
    public Creneau liberer(@PathVariable Long id) {
        Creneau creneau = afficher(id);
        creneau.setDisponible(true);
        return creneauRepo.save(creneau);
    }

    @Operation(summary = "Supprimer un créneau",
               description = "Refusé si le créneau est réservé")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Créneau supprimé", content = @Content),
        @ApiResponse(responseCode = "404", description = "Créneau introuvable", content = @Content),
        @ApiResponse(responseCode = "409", description = "Impossible de supprimer un créneau réservé", content = @Content)
    })
    @DeleteMapping("/creneaux/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        Creneau creneau = afficher(id);
        if (!creneau.isDisponible()) {
            throw new BusinessRuleException("Impossible de supprimer un créneau réservé");
        }
        creneauRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}