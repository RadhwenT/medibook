package com.medibook.patient.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.medibook.patient.model.Patient;

public interface PatientRepository extends JpaRepository<Patient, Long> {

    Optional<Patient> findByCin(String cin);

    boolean existsByCin(String cin);

    List<Patient> findByNomContainingIgnoreCase(String nom);
}