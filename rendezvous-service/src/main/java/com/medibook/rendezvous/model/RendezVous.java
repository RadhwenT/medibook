package com.medibook.rendezvous.model;

import java.time.LocalDateTime;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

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

    private Long patientId;

    private Long medecinId;

    private Long creneauId;

    private LocalDateTime dateHeure;

    private String motif;

    private StatutRendezVous statut;

    private LocalDateTime dateCreation;
}