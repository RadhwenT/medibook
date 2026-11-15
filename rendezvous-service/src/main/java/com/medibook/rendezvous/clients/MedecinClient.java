package com.medibook.rendezvous.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;

import com.medibook.rendezvous.clients.dto.CreneauDto;

@FeignClient(name = "medecin-service")
public interface MedecinClient {

    @GetMapping("/creneaux/{id}")
    CreneauDto trouverCreneau(@PathVariable("id") Long id);

    @PutMapping("/creneaux/{id}/reserver")
    CreneauDto reserverCreneau(@PathVariable("id") Long id);

    @PutMapping("/creneaux/{id}/liberer")
    CreneauDto libererCreneau(@PathVariable("id") Long id);
}