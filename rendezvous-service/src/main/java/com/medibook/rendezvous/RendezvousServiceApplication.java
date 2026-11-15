package com.medibook.rendezvous;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;

@EnableFeignClients
@OpenAPIDefinition(info = @Info(title = "MediBook - rendezvous-service", version = "1.0",
        description = "Prise, annulation et suivi des rendez-vous (MongoDB, OpenFeign)"))
@SpringBootApplication
public class RendezvousServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(RendezvousServiceApplication.class, args);
	}

}
