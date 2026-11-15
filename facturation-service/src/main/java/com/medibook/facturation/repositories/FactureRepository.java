package com.medibook.facturation.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medibook.facturation.model.Facture;
import com.medibook.facturation.model.StatutFacture;

public interface FactureRepository extends JpaRepository<Facture, Long> {

    boolean existsByRendezVousId(String rendezVousId);

    Optional<Facture> findByRendezVousId(String rendezVousId);

    List<Facture> findByPatientIdOrderByDateEmissionDesc(Long patientId);

    List<Facture> findByStatut(StatutFacture statut);
}