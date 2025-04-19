from flask import Flask, jsonify, request
import random
import string
import datetime
import time
import json

app = Flask(__name__)

# Mock data
services = [
    {
        "id": 1,
        "name": "2H",
        "code": "2H",
        "description": "2 Hour Delivery",
        "price": 15.0,
        "priceWithTva": 17.85,
        "currency": "RON",
        "serviceOptionalTaxes": []
    },
    {
        "id": 2,
        "name": "3H",
        "code": "3H",
        "description": "3 Hour Delivery",
        "price": 12.0,
        "priceWithTva": 14.28,
        "currency": "RON",
        "serviceOptionalTaxes": []
    },
    {
        "id": 3,
        "name": "6H",
        "code": "6H",
        "description": "6 Hour Delivery",
        "price": 10.0,
        "priceWithTva": 11.9,
        "currency": "RON",
        "serviceOptionalTaxes": []
    },
    {
        "id": 4,
        "name": "24H",
        "code": "24H",
        "description": "Door to Door Delivery",
        "price": 8.0,
        "priceWithTva": 9.52,
        "currency": "RON",
        "serviceOptionalTaxes": []
    },
    {
        "id": 5,
        "name": "Locker Sameday",
        "code": "Locker",
        "description": "EasyBox Delivery",
        "price": 7.0,
        "priceWithTva": 8.33,
        "currency": "RON",
        "serviceOptionalTaxes": []
    }
]

pickup_points = [
    {
        "id": 1,
        "sameday_id": 101,
        "name": "Main Warehouse",
        "county": "Bucharest",
        "city": "Bucharest",
        "address": "123 Main St, Bucharest",
        "contactPerson": "John Doe",
        "phone": "123-456-7890",
        "email": "john@example.com",
        "default": True
    },
    {
        "id": 2,
        "sameday_id": 102,
        "name": "Secondary Location",
        "county": "Cluj",
        "city": "Cluj-Napoca",
        "address": "456 Second Ave, Cluj-Napoca",
        "contactPerson": "Jane Smith",
        "phone": "098-765-4321",
        "email": "jane@example.com",
        "default": False
    },
    # Adding 58 more active locations
    {
        "id": 5,
        "samedayId": 104,
        "name": "Iasi Central Hub",
        "city": "Iasi",
        "county": "Iasi",
        "country": "Romania",
        "address": "Strada Palat 1, Iasi",
        "contactPerson": "Maria Popescu",
        "phone": "0232-123-456",
        "email": "iasi@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 6,
        "samedayId": 105,
        "name": "Brasov Distribution Center",
        "city": "Brasov",
        "county": "Brasov",
        "country": "Romania",
        "address": "Strada Muresenilor 27, Brasov",
        "contactPerson": "Andrei Ionescu",
        "phone": "0268-234-567",
        "email": "brasov@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 7,
        "samedayId": 106,
        "name": "Constanta Port Hub",
        "city": "Constanta",
        "county": "Constanta",
        "country": "Romania",
        "address": "Strada Portului 12, Constanta",
        "contactPerson": "Vasile Marin",
        "phone": "0241-345-678",
        "email": "constanta@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 8,
        "samedayId": 107,
        "name": "Craiova Logistics Center",
        "city": "Craiova",
        "county": "Dolj",
        "country": "Romania",
        "address": "Strada Decebal 15, Craiova",
        "contactPerson": "Elena Dumitrescu",
        "phone": "0251-456-789",
        "email": "craiova@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 9,
        "samedayId": 108,
        "name": "Galati River Port Hub",
        "city": "Galati",
        "county": "Galati",
        "country": "Romania",
        "address": "Strada Portului 8, Galati",
        "contactPerson": "Ion Popa",
        "phone": "0236-567-890",
        "email": "galati@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 10,
        "samedayId": 109,
        "name": "Oradea Border Hub",
        "city": "Oradea",
        "county": "Bihor",
        "country": "Romania",
        "address": "Strada Graniceri 3, Oradea",
        "contactPerson": "Ana Muresan",
        "phone": "0259-678-901",
        "email": "oradea@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 11,
        "samedayId": 110,
        "name": "Pitesti Distribution Center",
        "city": "Pitesti",
        "county": "Arges",
        "country": "Romania",
        "address": "Strada Principal 45, Pitesti",
        "contactPerson": "George Radu",
        "phone": "0248-789-012",
        "email": "pitesti@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 12,
        "samedayId": 111,
        "name": "Ploiesti Hub",
        "city": "Ploiesti",
        "county": "Prahova",
        "country": "Romania",
        "address": "Strada Independentei 78, Ploiesti",
        "contactPerson": "Maria Ionescu",
        "phone": "0244-890-123",
        "email": "ploiesti@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 13,
        "samedayId": 112,
        "name": "Sibiu Central",
        "city": "Sibiu",
        "county": "Sibiu",
        "country": "Romania",
        "address": "Strada Turnului 4, Sibiu",
        "contactPerson": "Alexandru Pop",
        "phone": "0269-901-234",
        "email": "sibiu@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 14,
        "samedayId": 113,
        "name": "Targu Mures Hub",
        "city": "Targu Mures",
        "county": "Mures",
        "country": "Romania",
        "address": "Strada Gheorghe Doja 12, Targu Mures",
        "contactPerson": "Elena Popa",
        "phone": "0265-012-345",
        "email": "targumures@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 15,
        "samedayId": 114,
        "name": "Bacau Distribution Center",
        "city": "Bacau",
        "county": "Bacau",
        "country": "Romania",
        "address": "Strada Republicii 56, Bacau",
        "contactPerson": "Vasile Ionescu",
        "phone": "0234-123-456",
        "email": "bacau@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 16,
        "samedayId": 115,
        "name": "Buzau Hub",
        "city": "Buzau",
        "county": "Buzau",
        "country": "Romania",
        "address": "Strada Unirii 23, Buzau",
        "contactPerson": "Maria Dumitrescu",
        "phone": "0238-234-567",
        "email": "buzau@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 17,
        "samedayId": 116,
        "name": "Calarasi Distribution Center",
        "city": "Calarasi",
        "county": "Calarasi",
        "country": "Romania",
        "address": "Strada Principala 89, Calarasi",
        "contactPerson": "Ion Popa",
        "phone": "0242-345-678",
        "email": "calarasi@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 18,
        "samedayId": 117,
        "name": "Deva Hub",
        "city": "Deva",
        "county": "Hunedoara",
        "country": "Romania",
        "address": "Strada Victoriei 34, Deva",
        "contactPerson": "Ana Muresan",
        "phone": "0254-456-789",
        "email": "deva@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 19,
        "samedayId": 118,
        "name": "Focsani Distribution Center",
        "city": "Focsani",
        "county": "Vrancea",
        "country": "Romania",
        "address": "Strada Libertatii 67, Focsani",
        "contactPerson": "George Radu",
        "phone": "0237-567-890",
        "email": "focsani@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 20,
        "samedayId": 119,
        "name": "Giurgiu Hub",
        "city": "Giurgiu",
        "county": "Giurgiu",
        "country": "Romania",
        "address": "Strada Tineretului 12, Giurgiu",
        "contactPerson": "Elena Popa",
        "phone": "0246-678-901",
        "email": "giurgiu@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 21,
        "samedayId": 120,
        "name": "Slatina Distribution Center",
        "city": "Slatina",
        "county": "Olt",
        "country": "Romania",
        "address": "Strada Independentei 45, Slatina",
        "contactPerson": "Maria Ionescu",
        "phone": "0249-789-012",
        "email": "slatina@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 22,
        "samedayId": 121,
        "name": "Slobozia Hub",
        "city": "Slobozia",
        "county": "Ialomita",
        "country": "Romania",
        "address": "Strada Principal 78, Slobozia",
        "contactPerson": "Vasile Pop",
        "phone": "0243-890-123",
        "email": "slobozia@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 23,
        "samedayId": 122,
        "name": "Suceava Distribution Center",
        "city": "Suceava",
        "county": "Suceava",
        "country": "Romania",
        "address": "Strada Stefan cel Mare 23, Suceava",
        "contactPerson": "Ion Dumitrescu",
        "phone": "0230-901-234",
        "email": "suceava@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 24,
        "samedayId": 123,
        "name": "Tulcea Hub",
        "city": "Tulcea",
        "county": "Tulcea",
        "country": "Romania",
        "address": "Strada Portului 56, Tulcea",
        "contactPerson": "Ana Popa",
        "phone": "0240-012-345",
        "email": "tulcea@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 25,
        "samedayId": 124,
        "name": "Vaslui Distribution Center",
        "city": "Vaslui",
        "county": "Vaslui",
        "country": "Romania",
        "address": "Strada Unirii 89, Vaslui",
        "contactPerson": "George Ionescu",
        "phone": "0235-123-456",
        "email": "vaslui@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 26,
        "samedayId": 125,
        "name": "Bucharest North Hub",
        "city": "Bucharest",
        "county": "Bucharest",
        "country": "Romania",
        "address": "Strada Nordului 34, Sector 1, Bucharest",
        "contactPerson": "Maria Popescu",
        "phone": "021-234-567",
        "email": "bucuresti.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 27,
        "samedayId": 126,
        "name": "Bucharest South Hub",
        "city": "Bucharest",
        "county": "Bucharest",
        "country": "Romania",
        "address": "Strada Sudului 67, Sector 4, Bucharest",
        "contactPerson": "Andrei Ionescu",
        "phone": "021-345-678",
        "email": "bucuresti.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 28,
        "samedayId": 127,
        "name": "Bucharest East Hub",
        "city": "Bucharest",
        "county": "Bucharest",
        "country": "Romania",
        "address": "Strada Estului 12, Sector 2, Bucharest",
        "contactPerson": "Vasile Marin",
        "phone": "021-456-789",
        "email": "bucuresti.est@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 29,
        "samedayId": 128,
        "name": "Bucharest West Hub",
        "city": "Bucharest",
        "county": "Bucharest",
        "country": "Romania",
        "address": "Strada Vestului 45, Sector 6, Bucharest",
        "contactPerson": "Elena Dumitrescu",
        "phone": "021-567-890",
        "email": "bucuresti.vest@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 30,
        "samedayId": 129,
        "name": "Cluj-Napoca North Hub",
        "city": "Cluj-Napoca",
        "county": "Cluj",
        "country": "Romania",
        "address": "Strada Nordului 78, Cluj-Napoca",
        "contactPerson": "Ion Popa",
        "phone": "0264-678-901",
        "email": "cluj.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 31,
        "samedayId": 130,
        "name": "Cluj-Napoca South Hub",
        "city": "Cluj-Napoca",
        "county": "Cluj",
        "country": "Romania",
        "address": "Strada Sudului 23, Cluj-Napoca",
        "contactPerson": "Ana Muresan",
        "phone": "0264-789-012",
        "email": "cluj.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 32,
        "samedayId": 131,
        "name": "Timisoara North Hub",
        "city": "Timisoara",
        "county": "Timis",
        "country": "Romania",
        "address": "Strada Nordului 56, Timisoara",
        "contactPerson": "George Radu",
        "phone": "0256-890-123",
        "email": "timisoara.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 33,
        "samedayId": 132,
        "name": "Timisoara South Hub",
        "city": "Timisoara",
        "county": "Timis",
        "country": "Romania",
        "address": "Strada Sudului 89, Timisoara",
        "contactPerson": "Maria Ionescu",
        "phone": "0256-901-234",
        "email": "timisoara.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 34,
        "samedayId": 133,
        "name": "Iasi North Hub",
        "city": "Iasi",
        "county": "Iasi",
        "country": "Romania",
        "address": "Strada Nordului 34, Iasi",
        "contactPerson": "Vasile Pop",
        "phone": "0232-012-345",
        "email": "iasi.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 35,
        "samedayId": 134,
        "name": "Iasi South Hub",
        "city": "Iasi",
        "county": "Iasi",
        "country": "Romania",
        "address": "Strada Sudului 67, Iasi",
        "contactPerson": "Elena Popa",
        "phone": "0232-123-456",
        "email": "iasi.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 36,
        "samedayId": 135,
        "name": "Brasov North Hub",
        "city": "Brasov",
        "county": "Brasov",
        "country": "Romania",
        "address": "Strada Nordului 12, Brasov",
        "contactPerson": "Ion Dumitrescu",
        "phone": "0268-234-567",
        "email": "brasov.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 37,
        "samedayId": 136,
        "name": "Brasov South Hub",
        "city": "Brasov",
        "county": "Brasov",
        "country": "Romania",
        "address": "Strada Sudului 45, Brasov",
        "contactPerson": "Ana Muresan",
        "phone": "0268-345-678",
        "email": "brasov.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 38,
        "samedayId": 137,
        "name": "Constanta North Hub",
        "city": "Constanta",
        "county": "Constanta",
        "country": "Romania",
        "address": "Strada Nordului 78, Constanta",
        "contactPerson": "George Radu",
        "phone": "0241-456-789",
        "email": "constanta.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 39,
        "samedayId": 138,
        "name": "Constanta South Hub",
        "city": "Constanta",
        "county": "Constanta",
        "country": "Romania",
        "address": "Strada Sudului 23, Constanta",
        "contactPerson": "Maria Ionescu",
        "phone": "0241-567-890",
        "email": "constanta.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 40,
        "samedayId": 139,
        "name": "Craiova North Hub",
        "city": "Craiova",
        "county": "Dolj",
        "country": "Romania",
        "address": "Strada Nordului 56, Craiova",
        "contactPerson": "Vasile Pop",
        "phone": "0251-678-901",
        "email": "craiova.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 41,
        "samedayId": 140,
        "name": "Craiova South Hub",
        "city": "Craiova",
        "county": "Dolj",
        "country": "Romania",
        "address": "Strada Sudului 89, Craiova",
        "contactPerson": "Elena Popa",
        "phone": "0251-789-012",
        "email": "craiova.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 42,
        "samedayId": 141,
        "name": "Galati North Hub",
        "city": "Galati",
        "county": "Galati",
        "country": "Romania",
        "address": "Strada Nordului 34, Galati",
        "contactPerson": "Ion Dumitrescu",
        "phone": "0236-890-123",
        "email": "galati.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 43,
        "samedayId": 142,
        "name": "Galati South Hub",
        "city": "Galati",
        "county": "Galati",
        "country": "Romania",
        "address": "Strada Sudului 67, Galati",
        "contactPerson": "Ana Muresan",
        "phone": "0236-901-234",
        "email": "galati.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 44,
        "samedayId": 143,
        "name": "Oradea North Hub",
        "city": "Oradea",
        "county": "Bihor",
        "country": "Romania",
        "address": "Strada Nordului 12, Oradea",
        "contactPerson": "George Radu",
        "phone": "0259-012-345",
        "email": "oradea.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 45,
        "samedayId": 144,
        "name": "Oradea South Hub",
        "city": "Oradea",
        "county": "Bihor",
        "country": "Romania",
        "address": "Strada Sudului 45, Oradea",
        "contactPerson": "Maria Ionescu",
        "phone": "0259-123-456",
        "email": "oradea.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 46,
        "samedayId": 145,
        "name": "Pitesti North Hub",
        "city": "Pitesti",
        "county": "Arges",
        "country": "Romania",
        "address": "Strada Nordului 78, Pitesti",
        "contactPerson": "Vasile Pop",
        "phone": "0248-234-567",
        "email": "pitesti.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 47,
        "samedayId": 146,
        "name": "Pitesti South Hub",
        "city": "Pitesti",
        "county": "Arges",
        "country": "Romania",
        "address": "Strada Sudului 23, Pitesti",
        "contactPerson": "Elena Popa",
        "phone": "0248-345-678",
        "email": "pitesti.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 48,
        "samedayId": 147,
        "name": "Ploiesti North Hub",
        "city": "Ploiesti",
        "county": "Prahova",
        "country": "Romania",
        "address": "Strada Nordului 56, Ploiesti",
        "contactPerson": "Ion Dumitrescu",
        "phone": "0244-456-789",
        "email": "ploiesti.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 49,
        "samedayId": 148,
        "name": "Ploiesti South Hub",
        "city": "Ploiesti",
        "county": "Prahova",
        "country": "Romania",
        "address": "Strada Sudului 89, Ploiesti",
        "contactPerson": "Ana Muresan",
        "phone": "0244-567-890",
        "email": "ploiesti.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 50,
        "samedayId": 149,
        "name": "Sibiu North Hub",
        "city": "Sibiu",
        "county": "Sibiu",
        "country": "Romania",
        "address": "Strada Nordului 34, Sibiu",
        "contactPerson": "George Radu",
        "phone": "0269-678-901",
        "email": "sibiu.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 51,
        "samedayId": 150,
        "name": "Sibiu South Hub",
        "city": "Sibiu",
        "county": "Sibiu",
        "country": "Romania",
        "address": "Strada Sudului 67, Sibiu",
        "contactPerson": "Maria Ionescu",
        "phone": "0269-789-012",
        "email": "sibiu.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 52,
        "samedayId": 151,
        "name": "Targu Mures North Hub",
        "city": "Targu Mures",
        "county": "Mures",
        "country": "Romania",
        "address": "Strada Nordului 12, Targu Mures",
        "contactPerson": "Vasile Pop",
        "phone": "0265-890-123",
        "email": "targumures.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 53,
        "samedayId": 152,
        "name": "Targu Mures South Hub",
        "city": "Targu Mures",
        "county": "Mures",
        "country": "Romania",
        "address": "Strada Sudului 45, Targu Mures",
        "contactPerson": "Elena Popa",
        "phone": "0265-901-234",
        "email": "targumures.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 54,
        "samedayId": 153,
        "name": "Bacau North Hub",
        "city": "Bacau",
        "county": "Bacau",
        "country": "Romania",
        "address": "Strada Nordului 78, Bacau",
        "contactPerson": "Ion Dumitrescu",
        "phone": "0234-012-345",
        "email": "bacau.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 55,
        "samedayId": 154,
        "name": "Bacau South Hub",
        "city": "Bacau",
        "county": "Bacau",
        "country": "Romania",
        "address": "Strada Sudului 23, Bacau",
        "contactPerson": "Ana Muresan",
        "phone": "0234-123-456",
        "email": "bacau.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 56,
        "samedayId": 155,
        "name": "Buzau North Hub",
        "city": "Buzau",
        "county": "Buzau",
        "country": "Romania",
        "address": "Strada Nordului 56, Buzau",
        "contactPerson": "George Radu",
        "phone": "0238-234-567",
        "email": "buzau.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 57,
        "samedayId": 156,
        "name": "Buzau South Hub",
        "city": "Buzau",
        "county": "Buzau",
        "country": "Romania",
        "address": "Strada Sudului 89, Buzau",
        "contactPerson": "Maria Ionescu",
        "phone": "0238-345-678",
        "email": "buzau.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 58,
        "samedayId": 157,
        "name": "Calarasi North Hub",
        "city": "Calarasi",
        "county": "Calarasi",
        "country": "Romania",
        "address": "Strada Nordului 34, Calarasi",
        "contactPerson": "Vasile Pop",
        "phone": "0242-456-789",
        "email": "calarasi.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 59,
        "samedayId": 158,
        "name": "Calarasi South Hub",
        "city": "Calarasi",
        "county": "Calarasi",
        "country": "Romania",
        "address": "Strada Sudului 67, Calarasi",
        "contactPerson": "Elena Popa",
        "phone": "0242-567-890",
        "email": "calarasi.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 60,
        "samedayId": 159,
        "name": "Deva North Hub",
        "city": "Deva",
        "county": "Hunedoara",
        "country": "Romania",
        "address": "Strada Nordului 12, Deva",
        "contactPerson": "Ion Dumitrescu",
        "phone": "0254-678-901",
        "email": "deva.nord@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 61,
        "samedayId": 160,
        "name": "Deva South Hub",
        "city": "Deva",
        "county": "Hunedoara",
        "country": "Romania",
        "address": "Strada Sudului 45, Deva",
        "contactPerson": "Ana Muresan",
        "phone": "0254-789-012",
        "email": "deva.sud@sameday.ro",
        "status": "active",
        "default": False
    },
    {
        "id": 62,
        "samedayId": 161,
        "name": "Focsani North Hub",
        "city": "Focsani",
        "county": "Vrancea",
        "country": "Romania",
        "address": "Strada Nordului 78, Focsani",
        "contactPerson": "George Radu",
        "phone": "0237-890-123",
        "email": "focsani.nord@sameday.ro",
        "status": "active",
        "default": False
    }
]

awbs = [
  {
    "id": 1,
    "awbNumber": "AWB12345678",
    "date": "2023-05-15",
    "status": "Delivered",
    "service": "Standard Delivery",
    "recipient": "John Doe",
    "delivered": True,
    "canceled": False,
    "trackingUrl": "https://sameday.ro/#awb=AWB12345678",
    "pdfLink": "https://sameday.ro/files/awb/AWB12345678.pdf"
  },
  {
    "id": 2,
    "awbNumber": "AWB87654321",
    "date": "2023-05-16",
    "status": "In Transit",
    "service": "Express Delivery",
    "recipient": "Jane Smith",
    "delivered": False,
    "canceled": False,
    "trackingUrl": "https://sameday.ro/#awb=AWB87654321",
    "pdfLink": "https://sameday.ro/files/awb/AWB87654321.pdf"
  },
  {
    "id": 3,
    "awbNumber": "AWB11223344",
    "date": "2023-05-17",
    "status": "Pending",
    "service": "Same Day Delivery",
    "recipient": "Bob Johnson",
    "delivered": False,
    "canceled": False,
    "trackingUrl": "https://sameday.ro/#awb=AWB11223344",
    "pdfLink": "https://sameday.ro/files/awb/AWB11223344.pdf"
  }
]

lockers = [
    {
        "id": 1,
        "name": "EasyBox 1",
        "county": "Bucharest",
        "city": "Bucharest",
        "address": "123 Locker St",
        "postalCode": "010101",
        "lat": 44.4268,
        "lng": 26.1025
    },
    {
        "id": 2,
        "name": "EasyBox 2",
        "county": "Cluj",
        "city": "Cluj-Napoca",
        "address": "456 Locker Ave",
        "postalCode": "400000",
        "lat": 46.7712,
        "lng": 23.6236
    }
]

# Authentication tokens
tokens = {}

# Authentication endpoint
@app.route('/api/authenticate', methods=['POST'])
def authenticate():
    # Check headers for username and password
    username = request.headers.get('X-Auth-Username')
    password = request.headers.get('X-Auth-Password')
    
    # Check JSON body for username and password if not in headers
    if not username or not password:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
    
    if username == 'test' and password == 'test':
        # Generate a random token
        token = ''.join(random.choices(string.ascii_letters + string.digits, k=32))
        expires_at = datetime.datetime.now() + datetime.timedelta(hours=24)
        tokens[token] = expires_at
        
        return jsonify({
            "token": token,
            "expires_at": expires_at.isoformat()
        }), 200
    else:
        return jsonify({
            "error": "Invalid credentials"
        }), 401

# Middleware to check authentication
def check_auth():
    token = request.headers.get('X-AUTH-TOKEN')
    if not token or token not in tokens or tokens[token] < datetime.datetime.now():
        return False
    return True

# Services endpoint
@app.route('/api/client/services', methods=['GET'])
def get_services():
    if not check_auth():
        return jsonify({"error": "Unauthorized"}), 401
    
    page = int(request.args.get('page', 1))
    count_per_page = int(request.args.get('countPerPage', 20))
    
    start = (page - 1) * count_per_page
    end = start + count_per_page
    
    return jsonify({
        "data": services[start:end],
        "meta": {
            "current_page": page,
            "per_page": count_per_page,
            "total": len(services)
        }
    }), 200

# Pickup points endpoint
@app.route('/api/client/pickup-points', methods=['GET'])
def get_pickup_points():
    if not check_auth():
        return jsonify({"error": "Unauthorized"}), 401
    
    return jsonify({
        "data": pickup_points,
        "meta": {
            "current_page": 1,
            "per_page": 20,
            "total": len(pickup_points)
        }
    }), 200

# AWBs endpoint
@app.route('/api/client/awbs', methods=['GET'])
def get_awbs():
    if not check_auth():
        return jsonify({"error": "Unauthorized"}), 401
    
    return jsonify({
        "data": awbs,
        "meta": {
            "current_page": 1,
            "per_page": 20,
            "total": len(awbs)
        }
    }), 200

# Lockers endpoint
@app.route('/api/client/lockers', methods=['GET'])
def get_lockers():
    if not check_auth():
        return jsonify({"error": "Unauthorized"}), 401
    
    lockers_list = request.args.get('lockersList')
    if lockers_list:
        locker_ids = [int(id) for id in lockers_list.split(',')]
        filtered_lockers = [locker for locker in lockers if locker['id'] in locker_ids]
    else:
        filtered_lockers = lockers
    
    page = int(request.args.get('page', 1))
    count_per_page = int(request.args.get('countPerPage', 20))
    
    start = (page - 1) * count_per_page
    end = start + count_per_page
    
    return jsonify({
        "data": filtered_lockers[start:end],
        "meta": {
            "current_page": page,
            "per_page": count_per_page,
            "total": len(filtered_lockers)
        }
    }), 200

@app.route('/api/client/awb', methods=['POST'])
def create_awb():
    if not check_auth():
        return jsonify({"error": "Unauthorized"}), 401
        
    try:
        data = request.get_json()
        
        # Generate a mock AWB number in the format "1SDYxxxxx"
        awb_number = f"1SDY{random.randint(100000, 999999)}"
        
        # Create parcel AWB numbers
        parcels = []
        for i, parcel in enumerate(data.get('parcels', []), 1):
            parcels.append({
                "position": i,
                "awbNumber": f"{awb_number}{str(i).zfill(3)}"  # e.g., 1SDY123456001
            })
        
        # Create a mock response
        response = {
            "awbNumber": awb_number,
            "awbCost": 9.55,
            "parcels": parcels,
            "pdfLink": f"https://api.sameday.ro/api/awb/download/{awb_number}",
            "pickupLogisticLocation": "B_MOGOSOAIA_A01",
            "deliveryLogisticLocation": "B_MOGOSOAIA_A01",
            "deliveryLogisticCircle": "Cerc 1",
            "returnAwbs": [
                {
                    "awbNumber": f"1SDYCS{awb_number[4:]}",  # Return AWB number
                    "awbCost": 12.65,
                    "serviceTaxId": 11
                }
            ],
            "sortingHub": "B_HUB_H01",
            "sortingHubId": 4,
            "deliveryLogisticLocationId": 1,
            "pickupLogisticLocationId": 1
        }
        
        return jsonify(response), 200
        
    except Exception as e:
        return jsonify({
            "error": "Bad Request",
            "message": str(e)
        }), 400

# Add CORS headers
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type,Authorization,X-AUTH-TOKEN,X-Auth-Username,X-Auth-Password'
    response.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,DELETE,OPTIONS'
    return response

if __name__ == '__main__':
    print("Starting Sameday Mock Server on http://localhost:5001")
    app.run(debug=True, host='0.0.0.0', port=5001)
