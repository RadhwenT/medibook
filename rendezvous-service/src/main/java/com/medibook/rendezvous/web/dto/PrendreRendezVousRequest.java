package com.medibook.rendezvous.web.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Donnees envoyees pour prendre un rendez-vous : le medecin et la date sont repris du creneau. */
public record PrendreRendezVousRequest(

        @Schema(example = "1")
        @NotNull(message = "L'id du patient est obligatoire")
        Long patientId,

        @Schema(example = "1")
        @NotNull(message = "L'id du créneau est obligatoire")
        Long creneauId,

        @Schema(example = "Douleur thoracique")
        @Size(max = 255, message = "Le motif ne doit pas dépasser 255 caractères")
        String motif) {
}
