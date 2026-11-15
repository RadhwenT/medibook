package com.medibook.rendezvous.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.medibook.rendezvous.clients.dto.FactureDto;
import com.medibook.rendezvous.clients.dto.FactureRequest;

@FeignClient(name = "facturation-service")
public interface FacturationClient {

    @PostMapping("/factures")
    FactureDto emettreFacture(@RequestBody FactureRequest request);
}