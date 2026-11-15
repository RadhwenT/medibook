package com.medibook.patient.web.dto;

import java.time.LocalDate;

import com.medibook.patient.model.Patient;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;

/** Donnees envoyees pour creer ou modifier un patient (l'id est gere par le serveur). */
public record PatientRequest(

        @Schema(example = "Ben Salah")
        @NotBlank(message = "Le nom est obligatoire")
        String nom,

        @Schema(example = "Amine")
        @NotBlank(message = "Le prénom est obligatoire")
        String prenom,

        @Schema(example = "12345678")
        @NotBlank(message = "Le CIN est obligatoire")
        @Pattern(regexp = "\\d{8}", message = "Le CIN doit contenir exactement 8 chiffres")
        String cin,

        @Schema(example = "98765432")
        @NotBlank(message = "Le téléphone est obligatoire")
        @Pattern(regexp = "\\d{8}", message = "Le téléphone doit contenir 8 chiffres")
        String telephone,

        @Schema(example = "amine@mail.tn")
        @Email(message = "Email invalide")
        String email,

        @Schema(example = "1998-05-14")
        @NotNull(message = "La date de naissance est obligatoire")
        @Past(message = "La date de naissance doit être dans le passé")
        LocalDate dateNaissance) {

    public Patient toPatient() {
        return Patient.builder()
                .nom(nom)
                .prenom(prenom)
                .cin(cin)
                .telephone(telephone)
                .email(email)
                .dateNaissance(dateNaissance)
                .build();
    }
}
