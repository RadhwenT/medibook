package com.medibook.medecin.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medibook.medecin.model.Medecin;

public interface MedecinRepository extends JpaRepository<Medecin, Long> {

    List<Medecin> findBySpecialiteId(Long specialiteId);

    List<Medecin> findByNomContainingIgnoreCase(String nom);

    boolean existsBySpecialiteId(Long specialiteId);
}