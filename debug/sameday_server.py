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
        "serviceCode": "2H_code",
        "deliveryType": {
            "id": 1,
            "name": "Sameday"
        },
        "defaultServices": True,
        "serviceOptionalTaxes": []
    },
    {
        "id": 2,
        "name": "3H",
        "serviceCode": "3H",
        "deliveryType": {
            "id": 1,
            "name": "Sameday"
        },
        "defaultServices": False,
        "serviceOptionalTaxes": []
    },
    {
        "id": 3,
        "name": "6H",
        "serviceCode": "6H",
        "deliveryType": {
            "id": 1,
            "name": "Sameday"
        },
        "defaultServices": False,
        "serviceOptionalTaxes": [
            {
                "costType": "Fix",
                "id": 17,
                "name": "Taxa selectabila",
                "tax": 10,
                "packageType": 0
            },
            {
                "costType": "Percentage",
                "id": 18,
                "name": "Taxa selectabila 2",
                "tax": 15,
                "packageType": 0
            }
        ]
    },
    {
        "id": 7,
        "name": "24H",
        "serviceCode": "24",
        "deliveryType": {
            "id": 2,
            "name": "NextDay"
        },
        "defaultServices": False,
        "serviceOptionalTaxes": [
            {
                "costType": "Fix",
                "id": 20,
                "name": "Reambalare",
                "tax": 6,
                "packageType": 1
            },
            {
                "costType": "Procentual",
                "id": 23,
                "name": "Deschidere Colet",
                "tax": 1.1,
                "packageType": 2,
                "taxCode": "OPCG"
            }
        ]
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

@app.route('/api/client/awb', methods=['POST'])
def create_awb():
    # temporarily disabled it pt ca primeam 401 la request 🙃
    # if not check_auth():
    #     return jsonify({"error": "Unauthorized"}), 401
        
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
            "awbCost": 12.34,
            "parcels": parcels,
            "pdfLink": f"https://example.com/awb/{awb_number}.pdf",
            "status": "Created"
        }
        # no fucking idea care ar trebui sa fie response-ul pt ca gasesc ceva pe git si altceva in docs 💀
        # response = {
        #     "awbNumber": awb_number,
        #     "awbCost": 9.55,
        #     "parcels": parcels,
        #     "pdfLink": f"https://api.sameday.ro/api/awb/download/{awb_number}",
        #     "pickupLogisticLocation": "B_MOGOSOAIA_A01",
        #     "deliveryLogisticLocation": "B_MOGOSOAIA_A01",
        #     "deliveryLogisticCircle": "Cerc 1",
        #     "returnAwbs": [
        #         {
        #             "awbNumber": f"1SDYCS{awb_number[4:]}",  # Return AWB number
        #             "awbCost": 12.65,
        #             "serviceTaxId": 11
        #         }
        #     ],
        #     "sortingHub": "B_HUB_H01",
        #     "sortingHubId": 4,
        #     "deliveryLogisticLocationId": 1,
        #     "pickupLogisticLocationId": 1
        # }
        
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
