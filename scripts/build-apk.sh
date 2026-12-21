#!/usr/bin/env bash
# Builds the installable Android APK inside Docker; nothing Android-related is installed
# on this machine. The APK lands in ./out/.
#
# The signing key lives in ~/.config/parceiro-cadmia (outside the repository). Back it up:
# without the same key, a new APK cannot update the installed app, and reinstalling
# erases the workouts stored on the phone.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
keys=${PARCEIRO_KEYS_DIR:-$HOME/.config/parceiro-cadmia}
image=parceiro-cadmia-android-build

if [ ! -f "$keys/release.keystore" ]; then
  echo "==> Criando a chave de assinatura em $keys"
  mkdir -p "$keys" && chmod 700 "$keys"
  head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32 > "$keys/password"
  chmod 600 "$keys/password"
  docker run --rm -v "$keys":/keys -u "$(id -u):$(id -g)" eclipse-temurin:21-jdk-noble \
    keytool -genkeypair -v -keystore /keys/release.keystore -alias parceiro-cadmia \
      -keyalg RSA -keysize 2048 -validity 36500 \
      -storepass "$(cat "$keys/password")" -keypass "$(cat "$keys/password")" \
      -dname "CN=Parceiro Cadmia"
  chmod 600 "$keys/release.keystore"
fi

echo "==> Preparando a imagem de build"
docker build -t "$image" "$root/docker/android"

mkdir -p "$root/out"
docker run --rm \
  -u "$(id -u):$(id -g)" \
  -e HOME=/tmp/home \
  -e GRADLE_USER_HOME=/cache/gradle \
  -e npm_config_cache=/cache/npm \
  -v parceiro-cadmia-build-cache:/cache \
  -v "$root":/src:ro \
  -v "$keys":/keys:ro \
  -v "$root/out":/out \
  "$image"
