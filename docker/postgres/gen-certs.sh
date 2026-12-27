#!/bin/sh
# Creates a private CA and a server cert for Postgres.
# The SAN must include "db" (the compose service name) for sslmode=verify-full.
# Usage: ./docker/postgres/gen-certs.sh [output-dir]   (default: ./ssl)
set -eu

DIR="${1:-ssl}"
mkdir -p "$DIR"
cd "$DIR"

openssl req -new -x509 -sha256 -days 3650 -nodes \
  -subj "/CN=search-engine-ca" -keyout root.key -out root.crt

openssl req -new -sha256 -nodes \
  -subj "/CN=db" -keyout server.key -out server.csr

printf "subjectAltName=DNS:db,DNS:localhost\n" > san.ext
openssl x509 -req -sha256 -days 825 -in server.csr \
  -CA root.crt -CAkey root.key -CAcreateserial \
  -extfile san.ext -out server.crt

rm -f server.csr san.ext root.srl
chmod 600 root.key server.key
chmod 644 root.crt server.crt

echo "Certificates written to $(pwd). Keep root.key offline."
