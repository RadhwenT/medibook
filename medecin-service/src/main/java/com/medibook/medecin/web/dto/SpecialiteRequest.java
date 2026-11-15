package com.medibook.medecin.web.dto;

import java.math.BigDecimal;

import com.medibook.medecin.model.Specialite;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** Donnees envoyees pour creer ou modifier une specialite. */
public record SpecialiteRequest(

        @Schema(example = "Cardiologie")
        @NotBlank(message = "Le nom de la spécialité est obligatoire")
        String nom,

        @Schema(example = "80.00")
        @NotNull(message = "Le tarif est obligatoire")
        @Positive(message = "Le tarif doit être positif")
        BigDecimal tarif) {

    public Specialite toSpecialite() {
        return Specialite.builder()
                .nom(nom)
                .tarif(tarif)
                .build();
    }
}
