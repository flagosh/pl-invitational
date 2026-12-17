#!/bin/bash
# Sube las funciones de notificaciones del PL Invitational a Firebase (paso 3).
P=pl-invitational-59862
cd ~ && rm -rf pl-invitational && git clone -q https://github.com/flagosh/pl-invitational && cd pl-invitational/functions && npm install --silent && cd .. || exit 1
gcloud config set project $P >/dev/null 2>&1
FB="npx -y firebase-tools@latest"
echo; echo "== Subiendo las funciones (2 a 4 minutos)… =="
# En Cloud Shell normalmente ya estás autorizado; si no, pide el login.
if ! $FB deploy --only functions --project $P --force; then
  echo; echo "== Falta autorizar: abre el link, autoriza y escribe el código que te dan =="
  $FB login --no-localhost && $FB deploy --only functions --project $P --force
fi
echo; echo "== Listo =="
