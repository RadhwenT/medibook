# MediBook – Plateforme de prise de rendez-vous médicaux

Application en **architecture microservices** (Spring Boot 4, Spring Cloud) : les patients réservent un créneau auprès d'un médecin, le rendez-vous est suivi jusqu'à la consultation, et la facture est émise automatiquement au tarif de la spécialité.

Projet réalisé dans le cadre du module **Développement d'applications réparties** – IIT (Institut International de Technologie), 3e année Licence Génie Logiciel et Systèmes d'Information.

[![CI](https://github.com/RadhwenT/medibook/actions/workflows/ci.yml/badge.svg)](https://github.com/RadhwenT/medibook/actions/workflows/ci.yml) ![Java](https://img.shields.io/badge/Java-25-orange) ![Spring Boot](https://img.shields.io/badge/Spring_Boot-4-6DB33F) ![Spring Cloud](https://img.shields.io/badge/Spring_Cloud-microservices-6DB33F) ![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)

- **4 microservices métiers**, chacun avec **sa propre base de données** (MySQL, PostgreSQL, MongoDB)
- **3 services d'infrastructure** : Config Server, Eureka, API Gateway
- **Communication entre services** avec OpenFeign
- **Une interface web** (React) pour la démonstration, qui n'utilise que l'API Gateway
- **Entièrement conteneurisé** : 13 conteneurs démarrés par une seule commande `docker compose up -d`
- **85 tests automatisés** (Postman) et un **jeu de données de démonstration**

> Une présentation du projet au format PDF (3 pages) est disponible dans [`docs/MediBook-Presentation.pdf`](docs/MediBook-Presentation.pdf).

## Aperçu

![Prise de rendez-vous : patient, médecin, puis créneau libre](docs/captures/prise-rendez-vous.jpg)

| Rendez-vous planifiés, à terminer ou à annuler | Médecins et prochain créneau libre |
| --- | --- |
| ![Liste des rendez-vous](docs/captures/rendez-vous.jpg) | ![Médecins et agendas](docs/captures/medecins.jpg) |

*Captures réalisées avec les données de démonstration fictives.*

---

## Architecture

```mermaid
flowchart LR
    Client["Client<br/>(navigateur, Postman)"] --> GW["API Gateway<br/>:8080"]

    GW --> P["patient-service<br/>:8081"]
    GW --> M["medecin-service<br/>:8082"]
    GW --> R["rendezvous-service<br/>:8083"]
    GW --> F["facturation-service<br/>:8084"]

    R -. "OpenFeign" .-> P
    R -. "OpenFeign" .-> M
    R -. "OpenFeign" .-> F

    P --- DBP[("MySQL<br/>db_patient")]
    M --- DBM[("PostgreSQL<br/>db_medecin")]
    R --- DBR[("MongoDB<br/>db_rendezvous")]
    F --- DBF[("MySQL<br/>db_facturation")]

    E["Eureka<br/>:8761"]
    C["Config Server<br/>:8888"] --- G[("Dépôt Git<br/>MyConfig")]
```

- **API Gateway** : point d'entrée unique ; route les requêtes vers les services en les trouvant par leur nom dans Eureka (`lb://patient-service`).
- **Eureka** : annuaire ; chaque service s'y inscrit au démarrage et y envoie un battement de cœur toutes les 30 s.
- **Config Server** : configuration centralisée, lue dans un dépôt Git (`MyConfig`) ; un profil `docker` adapte les adresses aux conteneurs.
- **OpenFeign** : rendezvous-service vérifie le patient, réserve ou libère le créneau, et émet la facture en appelant les autres services par leur nom.

## Microservices

| Service | Rôle | Base de données | Port |
|---|---|---|---|
| patient-service | Gestion des patients | MySQL (`db_patient`) | 8081 |
| medecin-service | Spécialités, médecins, créneaux de consultation | PostgreSQL (`db_medecin`) | 8082 |
| rendezvous-service | Prise, annulation et fin des rendez-vous | MongoDB (`db_rendezvous`) | 8083 |
| facturation-service | Émission et paiement des factures | MySQL (`db_facturation`) | 8084 |
| config-service | Configuration centralisée (backend Git) | – | 8888 |
| eureka-server | Découverte des services | – | 8761 |
| api-gateway | Point d'entrée unique, CORS | – | 8080 |

## Règles métier

- **Patients** : CIN unique (8 chiffres) ; téléphone sur 8 chiffres ; date de naissance dans le passé.
- **Spécialités** : nom unique ; tarif positif ; suppression refusée si des médecins y sont rattachés.
- **Créneaux** : dans le futur ; fin après le début ; pas de chevauchement pour un même médecin ; un créneau réservé ne peut pas être supprimé.
- **Rendez-vous** : cycle de vie `PLANIFIE → ANNULE` ou `PLANIFIE → TERMINE`
  - la prise vérifie le patient et réserve le créneau dans medecin-service ; le médecin et la date sont repris du créneau ;
  - l'annulation n'est possible que jusqu'à **24 h** avant et libère le créneau ;
  - la fin de consultation émet **automatiquement la facture** au tarif de la spécialité.
- **Factures** : une seule par rendez-vous ; payée une seule fois (espèces, carte ou chèque) ; jamais supprimée.

## Technologies

| Domaine | Technologies |
|---|---|
| Langage et framework | Java 25, Spring Boot 4.1, Spring Cloud 2025.1 |
| Microservices | Spring Cloud Config, Netflix Eureka, Spring Cloud Gateway (WebFlux), OpenFeign |
| Données | Spring Data JPA (Hibernate), Spring Data MongoDB, MySQL 8.4, PostgreSQL 17, MongoDB 8 |
| API | REST, Bean Validation, springdoc-openapi (Swagger), Lombok |
| Supervision | Spring Boot Actuator (`/actuator/health`) |
| Conteneurs | Docker, Docker Compose |
| Tests | Postman (85 tests automatisés) |
| Outils | Spring Tool Suite, Maven, Git, Adminer, MongoDB Compass |


---

## Lancer le projet

### Prérequis
- **Docker Desktop**
- **JDK 25** et **Maven** (ou Spring Tool Suite), pour construire les `.jar`
- **Postman**, pour les tests et le jeu de démo

### 1. Le projet et sa configuration
La configuration centralisée se trouve dans `config-service/src/main/resources/MyConfig/` : c'est un
**dépôt Git séparé**, [`medibook-config`](https://github.com/RadhwenT/medibook-config), lu par le Config Server
et intégré ici comme **sous-module**. Après le projet, il faut donc cloner la configuration à sa place :

```bash
git clone https://github.com/RadhwenT/medibook.git
cd medibook
git clone https://github.com/RadhwenT/medibook-config.git config-service/src/main/resources/MyConfig
```

(Avec `--recurse-submodules`, Git ne crée pas de vrai dossier `.git` dans `MyConfig`, et le Config Server ne trouve alors pas son dépôt une fois dans Docker.)

Créer le fichier des identifiants des bases (s'il n'existe pas déjà) :

```bash
cp .env.example .env        # Windows : copy .env.example .env
```

### 2. Construire les `.jar`
Si les fichiers `target/*.jar` sont déjà présents dans les 7 projets, passer directement à l'étape 3.
Sinon, dans chacun des 7 projets (ou avec *Run As → Maven build… → `clean package`* dans Spring Tool Suite) :

```bash
mvn clean package -DskipTests
```

### 3. Démarrer toute l'application

```bash
docker compose up -d
docker compose ps
```

Les conteneurs démarrent dans l'ordre des dépendances (bases et Config Server, puis services métiers, puis Gateway, puis interface web). Compter 1 à 2 minutes avant que les 11 services surveillés soient **healthy**.

### 4. Charger les données de démonstration (facultatif)
Importer `postman/MediBook-Jeu-de-demo.postman_collection.json` dans Postman, puis **Run collection** (bases vides : `docker compose down -v` puis `docker compose up -d`).

Le jeu de démo crée 5 spécialités, 6 médecins, 48 créneaux, 10 patients, 12 rendez-vous (planifiés, annulés, terminés) et 3 factures, en passant par l'API et ses règles métier.

---

## Accès

| Outil | URL |
|---|---|
| **Interface web** | **http://localhost:3000** |
| API (Gateway) | http://localhost:8080 – ex. `/patients`, `/medecins`, `/rendezvous`, `/factures` |
| Swagger | http://localhost:8081/swagger-ui.html (de 8081 à 8084, un par service) |
| Eureka | http://localhost:8761 |
| Config Server | http://localhost:8888/patient-service/docker |
| Santé d'un service | http://localhost:8081/actuator/health |
| Adminer (MySQL, PostgreSQL) | http://localhost:8090 |
| MongoDB | `mongodb://medibook:medibook@localhost:27018/?authSource=admin` |

## Interface web

Une interface minimale (React + Vite, servie par Nginx) permet de faire la démonstration sans Postman :

| Écran | Ce qu'il fait | Appels à la Gateway |
|---|---|---|
| Médecins | Liste par spécialité, tarif et prochain créneau libre | `GET /specialites`, `GET /medecins`, `GET /medecins/{id}/creneaux` |
| Prendre un rendez-vous | Patient, médecin, créneau dans un agenda, motif | `GET /patients`, `POST /rendezvous` |
| Rendez-vous | Filtre par statut, terminer ou annuler | `GET /rendezvous`, `PUT /rendezvous/{id}/terminer`, `PUT /rendezvous/{id}/annuler` |
| Factures | Filtre par statut, encaissement | `GET /factures`, `PUT /factures/{id}/payer` |

Le navigateur appelle **uniquement l'API Gateway** (`http://localhost:8080`, autorisée par la configuration CORS de la Gateway) : aucun microservice n'a été modifié pour l'interface. Les erreurs du back (404, 409, 503) sont affichées telles quelles, ce qui permet de montrer les règles métier et la panne d'un service.

En développement (Node 22) : `cd frontend`, `npm install`, `npm run dev` puis http://localhost:5173.

## Principaux endpoints (via la Gateway)

| Méthode | URL | Description |
|---|---|---|
| GET / POST | `/patients` | Lister / créer un patient |
| GET / PUT / DELETE | `/patients/{id}` | Lire / modifier / supprimer |
| GET | `/specialites`, `/medecins?specialiteId=` | Spécialités, médecins (filtre optionnel) |
| GET / POST | `/medecins/{id}/creneaux?disponibles=true` | Créneaux d'un médecin / ajouter un créneau |
| PUT | `/creneaux/{id}/reserver`, `/creneaux/{id}/liberer` | Réserver / libérer (appelés par rendezvous-service) |
| GET / POST | `/rendezvous?statut=` | Lister / prendre un rendez-vous |
| PUT | `/rendezvous/{id}/annuler`, `/rendezvous/{id}/terminer` | Annuler / terminer (émet la facture) |
| GET | `/factures?statut=`, `/factures/rendezvous/{id}` | Lister les factures / facture d'un rendez-vous |
| PUT | `/factures/{id}/payer?mode=CARTE` | Payer une facture |

La documentation complète, avec les codes de réponse et des exemples, est dans le Swagger de chaque service.

## Tests

La collection `postman/MediBook.postman_collection.json` contient **85 tests automatisés**, tous exécutés via la Gateway : cas nominaux, validation (400), ressources introuvables (404), règles métier (409), communication entre services (réservation et libération des créneaux, facture automatique).

À chaque push, GitHub Actions compile les services, démarre les 13 conteneurs et lance ces 85 tests avec Newman.

## Structure du dépôt

```
medibook/
├── api-gateway/            Point d'entrée unique (Spring Cloud Gateway)
├── config-service/         Config Server (MyConfig : dépôt Git séparé)
├── eureka-server/          Annuaire des services
├── patient-service/        Patients – MySQL
├── medecin-service/        Spécialités, médecins, créneaux – PostgreSQL
├── rendezvous-service/     Rendez-vous – MongoDB, OpenFeign
├── facturation-service/    Factures – MySQL
├── frontend/               Interface web React (Vite), servie par Nginx
├── postman/                Collection de tests et jeu de démo
├── docs/                   Présentation du projet (PDF)
├── docker-compose.yml      13 conteneurs
└── .env.example            Identifiants des bases (à copier en .env)
```

Chaque microservice suit la même organisation : `model` (entités), `repositories`, `web/controller`, `web/dto` (requêtes validées), `exceptions` (gestion centralisée des erreurs).

## Auteur

**Radhwen Trabelsi** – 3e année Licence Génie Logiciel et Systèmes d'Information, IIT · [Portfolio](https://radhwentrabelsi.github.io/fr/projets/medibook) · [LinkedIn](https://www.linkedin.com/in/radhwen-trabelsi)
