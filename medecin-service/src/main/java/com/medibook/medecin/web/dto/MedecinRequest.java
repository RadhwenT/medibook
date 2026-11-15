package com.medibook.medecin.web.dto;

import com.medibook.medecin.model.Medecin;
import com.medibook.medecin.model.Specialite;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/** Donnees envoyees pour creer ou modifier un medecin : la specialite est designee par son id. */
public record MedecinRequest(

        @Schema(example = "Trabelsi")
        @NotBlank(message = "Le nom est obligatoire")
        String nom,

        @Schema(example = "Sami")
        @NotBlank(message = "Le prénom est obligatoire")
        String prenom,

        @Schema(example = "22334455")
        @NotBlank(message = "Le téléphone est obligatoire")
        @Pattern(regexp = "\\d{8}", message = "Le téléphone doit contenir 8 chiffres")
        String telephone,

        @Schema(example = "sami@clinique.tn")
        @Email(message = "Email invalide")
        String email,

        @Schema(example = "1")
        @NotNull(message = "L'id de la spécialité est obligatoire")
        Long specialiteId) {

    public Medecin toMedecin(Specialite specialite) {
        return Medecin.builder()
                .nom(nom)
                .prenom(prenom)
                .telephone(telephone)
                .email(email)
                .specialite(specialite)
                .build();
    }
}
