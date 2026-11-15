package com.medibook.facturation.web.dto;

import java.math.BigDecimal;

import com.medibook.facturation.model.Facture;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** Donnees envoyees pour emettre une facture (statut et dates geres par le serveur). */
public record EmettreFactureRequest(

        @Schema(example = "6737b2f1a4c3e15d2b8f9a01")
        @NotBlank(message = "L'id du rendez-vous est obligatoire")
        String rendezVousId,

        @Schema(example = "1")
        @NotNull(message = "L'id du patient est obligatoire")
        Long patientId,

        @Schema(example = "80.00")
        @NotNull(message = "Le montant est obligatoire")
        @Positive(message = "Le montant doit être positif")
        BigDecimal montant) {

    public Facture toFacture() {
        return Facture.builder()
                .rendezVousId(rendezVousId)
                .patientId(patientId)
                .montant(montant)
                .build();
    }
}
