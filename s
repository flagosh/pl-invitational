#!/bin/bash
# Sube las funciones de notificaciones del PL Invitational a Firebase (paso 3).
P=pl-invitational-59862
cd ~ && rm -rf pl-invitational && git clone -q https://github.com/flagosh/pl-invitational && cd pl-invitational/functions && npm install --silent && cd .. || exit 1
gcloud config set project $P >/dev/null 2>&1
echo; echo "== Habilitando servicios de Google (1 a 2 minutos)… =="
gcloud services enable cloudfunctions.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com cloudscheduler.googleapis.com pubsub.googleapis.com run.googleapis.com eventarc.googleapis.com fcm.googleapis.com --project $P
echo; echo "== Subiendo las funciones (2 a 4 minutos)… =="
if npx -y firebase-tools@latest deploy --only functions --project $P --force --non-interactive; then
  echo; echo "== Listo =="
else
  echo; echo "== Hubo un error: manda un pantallazo de lo de arriba =="
fi
