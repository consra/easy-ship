FROM python:3.9-slim

WORKDIR /app

# Install Flask and psycopg2 (PostgreSQL adapter for Python)
RUN pip install flask psycopg2-binary

# Expose the port the app runs on
EXPOSE 5001

# Command to run the app
CMD ["python", "sameday_server.py"]