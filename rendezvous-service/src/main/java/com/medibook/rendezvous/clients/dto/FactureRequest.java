package com.medibook.rendezvous.clients.dto;

import java.math.BigDecimal;

public record FactureRequest(String rendezVousId, Long patientId, BigDecimal montant) { }