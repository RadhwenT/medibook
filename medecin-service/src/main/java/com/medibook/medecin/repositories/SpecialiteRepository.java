package com.medibook.medecin.repositories;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medibook.medecin.model.Specialite;

public interface SpecialiteRepository extends JpaRepository<Specialite, Long> {

    boolean existsByNomIgnoreCase(String nom);
}