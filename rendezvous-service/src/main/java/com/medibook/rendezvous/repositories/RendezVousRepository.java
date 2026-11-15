package com.medibook.rendezvous.repositories;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.medibook.rendezvous.model.RendezVous;
import com.medibook.rendezvous.model.StatutRendezVous;

public interface RendezVousRepository extends MongoRepository<RendezVous, String> {

    List<RendezVous> findByPatientIdOrderByDateHeureDesc(Long patientId);

    List<RendezVous> findByMedecinIdOrderByDateHeureAsc(Long medecinId);

    List<RendezVous> findByStatut(StatutRendezVous statut);

    boolean existsByCreneauIdAndStatut(Long creneauId, StatutRendezVous statut);
}