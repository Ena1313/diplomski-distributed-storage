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

- vm-master → backend koordinator - 192.168.56.10
- vm-node-1 → storage node - 192.168.56.11 
- vm-node-2 → storage node - 192.168.56.12
- vm-node-3 → dodatni storage node koji se može dodati kroz web sučelje - 192.168.56.13

Komunikacija između servisa odvija se preko statičkih privatnih IP adresa.
Novi storage node mora biti prethodno pripremljen kao virtualni stroj, a zatim se kroz web sučelje dodaje u sustav unosom naziva i Base URL adrese.
