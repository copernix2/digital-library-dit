# Bibliothèque Numérique DIT

Application web moderne de gestion de bibliothèque académique, développée en architecture microservices, avec système de recommandation de livres, base de données relationnelle, conteneurisation Docker et pipeline DVC minimal.  
Ce projet répond à l’esprit de l’énoncé : gestion des livres, utilisateurs et emprunts, système de recommandation, usage de Git, Docker/Docker Compose et DVC [Source](https://www.genspark.ai/api/files/s/OOFUvO2f)

---

## Sommaire

- [Présentation](#présentation)
- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Stack technique](#stack-technique)
- [Arborescence](#arborescence)
- [Installation en local](#installation-en-local)
- [Configuration](#configuration)
- [Lancement](#lancement)
- [Accès aux services](#accès-aux-services)
- [Endpoints API](#endpoints-api)
- [Système de recommandation](#système-de-recommandation)
- [DVC](#dvc)
- [Git et workflow](#git-et-workflow)
- [Améliorations possibles](#améliorations-possibles)
- [Auteur](#auteur)

---

## Présentation

Le projet **Bibliothèque Numérique DIT** a pour objectif de moderniser la gestion d’une bibliothèque académique.

L’application permet :

- d’administrer un catalogue de livres
- de gérer les utilisateurs
- d’enregistrer les emprunts et les retours
- de suivre les retards
- de proposer des recommandations de livres à partir de l’historique des emprunts

L’interface a été pensée dans un style moderne avec **React + Tailwind CSS**, tandis que le backend repose sur plusieurs microservices indépendants.

---

## Fonctionnalités

### Gestion des livres
- ajout de livres
- consultation du catalogue
- recherche par titre, auteur, catégorie ou ISBN
- affichage du nombre de copies disponibles

### Gestion des utilisateurs
- consultation des utilisateurs
- distinction des rôles :
  - étudiant
  - enseignant
  - personnel

### Gestion des emprunts
- création d’un emprunt
- retour d’un livre
- mise à jour automatique du stock
- détection des retards
- affichage de l’historique des prêts

### Recommandations
- sélection d’un utilisateur
- affichage de suggestions personnalisées
- réentraînement manuel du moteur de recommandation

### Interface moderne
- dashboard avec statistiques
- cartes visuelles
- filtres de recherche
- état de chargement
- messages de succès / erreur
- affichage propre des recommandations

---

## Architecture

Le projet est organisé en microservices :

- **book-service** : gestion des livres
- **user-service** : gestion des utilisateurs
- **loan-service** : gestion des emprunts et retours
- **recommendation-service** : moteur de recommandation en FastAPI
- **api-gateway** : point d’entrée unique pour le frontend
- **frontend** : interface React + Tailwind
- **postgres** : base de données relationnelle PostgreSQL

Cette organisation respecte l’approche microservices demandée dans le sujet [Source](https://www.genspark.ai/api/files/s/OOFUvO2f)

---

## Stack technique

### Frontend
- React
- Vite
- Tailwind CSS

### Backend
- Node.js
- Express
- FastAPI

### Base de données
- PostgreSQL

### Conteneurisation
- Docker
- Docker Compose

### Machine Learning
- Python
- pandas
- scikit-learn

### Versioning
- Git
- DVC

---

## Arborescence

```text
digital-library/
├── .env.example
├── docker-compose.yml
├── README.md
├── db/
│   └── init.sql
├── services/
│   ├── api-gateway/
│   │   ├── Dockerfile
│   │   ├── index.js
│   │   └── package.json
│   ├── book-service/
│   │   ├── Dockerfile
│   │   ├── index.js
│   │   └── package.json
│   ├── user-service/
│   │   ├── Dockerfile
│   │   ├── index.js
│   │   └── package.json
│   ├── loan-service/
│   │   ├── Dockerfile
│   │   ├── index.js
│   │   └── package.json
│   └── recommendation-service/
│       ├── Dockerfile
│       ├── main.py
│       └── requirements.txt
├── frontend/
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
└── ml/
    ├── data/
    │   └── loans.csv
    ├── dvc.yaml
    ├── evaluate.py
    ├── preprocess.py
    ├── requirements.txt
    └── train.py
