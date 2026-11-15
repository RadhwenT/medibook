package com.medibook.rendezvous.clients.dto;

import java.math.BigDecimal;

public record FactureDto(Long id, String rendezVousId, BigDecimal montant, String statut) { }