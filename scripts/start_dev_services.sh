#!/bin/sh
set -e

PGDATA=/dev/shm/pg_data
mkdir -p /run/postgresql
chown -R postgres:postgres /run/postgresql
chmod 775 /run/postgresql

if [ ! -f "$PGDATA/PG_VERSION" ]; then
    rm -rf "$PGDATA"
    mkdir -p "$PGDATA"
    chown -R postgres:postgres "$PGDATA"
    chmod 700 "$PGDATA"
    su - postgres -c "initdb -D $PGDATA --auth=trust"
    su - postgres -c "echo \"listen_addresses = '*'\" >> $PGDATA/postgresql.conf"
    su - postgres -c "echo \"host all all 0.0.0.0/0 trust\" >> $PGDATA/pg_hba.conf"
    su - postgres -c "echo \"host all all 127.0.0.1/32 trust\" >> $PGDATA/pg_hba.conf"
fi

# Start redis in background
pgrep redis-server >/dev/null || nohup redis-server --protected-mode no --bind 0.0.0.0 >/dev/null 2>&1 &

# Start postgres in background
pgrep -f "postgres -D" >/dev/null || su - postgres -c "nohup postgres -D $PGDATA -h 0.0.0.0 -p 5432 >/dev/null 2>&1 &"

sleep 2

# Create database imagegen if needed
su - postgres -c "psql -U postgres -tc \"SELECT 1 FROM pg_database WHERE datname = 'imagegen'\" | grep -q 1 || psql -U postgres -c 'CREATE DATABASE imagegen;'"
su - postgres -c "psql -U postgres -c \"ALTER USER postgres WITH PASSWORD 'postgres';\""

netstat -tlpn
echo "SERVICES_ONLINE"
