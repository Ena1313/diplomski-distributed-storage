# Distributed File Storage System

A web application for distributed file storage, developed as a Master's thesis.

---

## Technologies

- Node.js + Express
- React + Vite + MUI
- SQLite
- Docker
- VirtualBox virtual machines

---

## System Architecture

The system consists of:

- a central backend coordinator
- distributed storage nodes
- a web frontend application

The backend is responsible for:

- file upload and download
- file segmentation (1 MB chunks)
- chunk replication
- failover mechanisms
- rebalancing logic
- node management
- metadata management

Storage nodes run as separate services, each with its own storage space.

---

## Distributed VM Setup

The final version of the system supports deployment across multiple VirtualBox virtual machines:

- vm-master → backend coordinator – 192.168.56.10
- vm-node-1 → storage node – 192.168.56.11
- vm-node-2 → storage node – 192.168.56.12
- vm-node-3 → additional storage node that can be added through the web interface – 192.168.56.13

Services communicate over static private IP addresses.
A new storage node must first be prepared as a virtual machine, and then added to the system through the web interface by entering its name and Base URL.
