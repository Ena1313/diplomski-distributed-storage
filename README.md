# Distribuirani sustav za skladištenje podataka

Web aplikacija za distribuiranu pohranu datoteka razvijena kao diplomski rad.

---

## Tehnologije

- Node.js + Express
- React + Vite + MUI
- SQLite
- Docker
- VirtualBox virtualni strojevi

---

## Arhitektura sustava

Sustav se sastoji od:

- centralnog backend koordinatora
- distribuiranih storage nodeova
- web frontend aplikacije

Backend je odgovoran za:

- upload i download datoteka
- segmentaciju datoteka (1MB chunkovi)
- replikaciju segmenata
- failover mehanizme
- rebalance logiku
- upravljanje nodeovima
- upravljanje metapodacima

Storage nodeovi rade kao zasebni servisi s vlastitim prostorom za pohranu podataka.

---

## Distribuirani VM setup

Finalna verzija sustava podržava deployment preko više VirtualBox virtualnih strojeva:

- vm-master → backend koordinator
- vm-node-1 → storage node
- vm-node-2 → storage node

Komunikacija između servisa odvija se preko statičkih privatnih IP adresa.
