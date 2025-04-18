from flask import Flask, jsonify, request
import random
import string
import datetime
import time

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

# Updated pickup points with the requested fields
pickup_points = [
    {
        "id": 1,
        "samedayId": 101,
        "name": "Main Warehouse",
        "city": "Bucharest",
        "county": "Bucharest",
        "country": "Romania",
        "address": "123 Main St, Bucharest",
        "contactPerson": "John Doe",
        "phone": "123-456-7890",
        "email": "john@example.com",
        "status": "active",
        "default": True
    },
    {
        "id": 2,
        "samedayId": 102,
        "name": "Secondary Location",
        "city": "Cluj-Napoca",
        "county": "Cluj",
        "country": "Romania",
        "address": "456 Second Ave, Cluj-Napoca",
        "contactPerson": "Jane Smith",
        "phone": "098-765-4321",
        "email": "jane@example.com",
        "status": "active",
        "default": False
    },
    {
        "id": 3,
        "samedayId": 103,
        "name": "Timisoara Branch",
        "city": "Timisoara",
        "county": "Timis",
        "country": "Romania",
        "address": "789 Third Blvd, Timisoara",
        "contactPerson": "Alex Brown",
        "phone": "111-222-3333",
        "email": "alex@example.com",
        "status": "inactive",
        "default": False
    },
        {
        "id": 4,
        "samedayId": 5,
        "name": "Timisoara Branch",
        "city": "Timisoara",
        "county": "Timis",
        "country": "Romania",
        "address": "789 Third Blvd, Timisoara",
        "contactPerson": "Alex Brown",
        "phone": "111-222-3333",
        "email": "alex@example.com",
        "status": "inactive",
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
        "recipient": "John Doe"
    },
    {
        "id": 2,
        "awbNumber": "AWB87654321",
        "date": "2023-05-16",
        "status": "In Transit",
        "service": "Express Delivery",
        "recipient": "Jane Smith"
    },
    {
        "id": 3,
        "awbNumber": "AWB11223344",
        "date": "2023-05-17",
        "status": "Pending",
        "service": "Same Day Delivery",
        "recipient": "Bob Johnson"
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
    
    page = int(request.args.get('page', 1))
    count_per_page = int(request.args.get('countPerPage', 20))
    
    start = (page - 1) * count_per_page
    end = start + count_per_page
    
    return jsonify({
        "data": pickup_points[start:end],
        "meta": {
            "current_page": page,
            "per_page": count_per_page,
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

# Add CORS headers
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type,Authorization,X-AUTH-TOKEN,X-Auth-Username,X-Auth-Password'
    response.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,DELETE,OPTIONS'
    return response

if __name__ == '__main__':
    print("Starting Sameday Mock Server on http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)
