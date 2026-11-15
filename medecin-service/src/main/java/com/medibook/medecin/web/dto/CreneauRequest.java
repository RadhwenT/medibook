package com.medibook.medecin.web.dto;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.medibook.medecin.model.Creneau;
import com.medibook.medecin.model.Medecin;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;

/** Donnees envoyees pour creer un creneau : le medecin vient de l'URL, la disponibilite du serveur. */
public record CreneauRequest(

        @Schema(example = "2026-12-01T09:00:00")
        @NotNull(message = "La date de début est obligatoire")
        @Future(message = "Le créneau doit être dans le futur")
        LocalDateTime debut,

        @Schema(example = "2026-12-01T09:30:00")
        @NotNull(message = "La date de fin est obligatoire")
        LocalDateTime fin) {

    @JsonIgnore
    @AssertTrue(message = "L'heure de fin doit être après l'heure de début")
    public boolean isPlageValide() {
        return debut == null || fin == null || fin.isAfter(debut);
    }

    public Creneau toCreneau(Medecin medecin) {
        return Creneau.builder()
                .debut(debut)
                .fin(fin)
                .disponible(true)
                .medecin(medecin)
                .build();
    }
}
