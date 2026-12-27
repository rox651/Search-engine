#!/bin/sh
# Postgres refuses a private key that is not owned by its user with 0600.
# Bind mounts keep host ownership, so copy the certs and fix permissions first.
set -eu

mkdir -p /etc/postgresql/ssl
cp /ssl/server.crt /ssl/server.key /ssl/root.crt /etc/postgresql/ssl/
chown -R postgres:postgres /etc/postgresql/ssl
chmod 600 /etc/postgresql/ssl/server.key

exec docker-entrypoint.sh "$@"
