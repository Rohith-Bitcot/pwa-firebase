#!/bin/bash

# Wait until Vault secrets are available
while [ ! -f /vault/secrets/.env ]; do
    echo "Waiting for Vault secrets..."
    sleep 2
done

# Set environment

cp /vault/secrets/.env /usr/src/app/.env
chmod 600 /usr/src/app/.env
echo ".env file copied from Vault successfully."

npm run build

echo "running bash script"
echo "starting server"

npm run start