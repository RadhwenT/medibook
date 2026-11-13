package com.medibook.medecin.repositories;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medibook.medecin.model.Creneau;

public interface CreneauRepository extends JpaRepository<Creneau, Long> {

    List<Creneau> findByMedecinIdOrderByDebutAsc(Long medecinId);

    List<Creneau> findByMedecinIdAndDisponibleTrueOrderByDebutAsc(Long medecinId);

    boolean existsByMedecinId(Long medecinId);

    boolean existsByMedecinIdAndDebutBeforeAndFinAfter(Long medecinId, LocalDateTime fin, LocalDateTime debut);
}