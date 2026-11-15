package com.medibook.rendezvous.model;

import java.time.LocalDateTime;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Document(collection = "rendezvous")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RendezVous {

    @Id
    private String id;

    @NotNull(message = "L'id du patient est obligatoire")
    private Long patientId;

    @NotNull(message = "L'id du médecin est obligatoire")
    private Long medecinId;

    @NotNull(message = "L'id du créneau est obligatoire")
    private Long creneauId;

    @NotNull(message = "La date et l'heure sont obligatoires")
    @Future(message = "Le rendez-vous doit être dans le futur")
    private LocalDateTime dateHeure;

    @Size(max = 255, message = "Le motif ne doit pas dépasser 255 caractères")
    private String motif;

    private StatutRendezVous statut;

    private LocalDateTime dateCreation;
}