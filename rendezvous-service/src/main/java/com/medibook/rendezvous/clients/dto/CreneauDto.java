package com.medibook.rendezvous.clients.dto;

import java.time.LocalDateTime;

public record CreneauDto(Long id, LocalDateTime debut, LocalDateTime fin, boolean disponible, MedecinDto medecin) {
}