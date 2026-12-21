#!/usr/bin/env bash
# Runs inside the build container. Expects:
#   /src  the project, read-only
#   /keys release.keystore and password (signing key, kept outside the repository)
#   /out  where the signed APK is written
set -euo pipefail
mkdir -p "$HOME"

echo "==> Copiando o projeto"
rsync -rlt --omit-dir-times --delete \
  --exclude node_modules --exclude android --exclude ios --exclude .expo \
  --exclude dist --exclude .playwright-mcp --exclude .git \
  /src/ /work/

echo "==> Instalando dependências"
npm ci --no-audit --no-fund

echo "==> Gerando o projeto Android"
CI=1 npx expo prebuild --platform android --clean --no-install

echo "==> Compilando"
cd android
# arm64-v8a covers practically every phone from the last years and keeps the APK small.
./gradlew assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a

version=$(node -p "require('/work/app.json').expo.version")
apk_in=app/build/outputs/apk/release/app-release.apk
apk_out=/out/parceiro-cadmia-${version}.apk

echo "==> Assinando com a chave do app"
"$ANDROID_HOME/build-tools/37.0.0/apksigner" sign \
  --ks /keys/release.keystore --ks-pass file:/keys/password --ks-key-alias parceiro-cadmia \
  --out "$apk_out" "$apk_in"
"$ANDROID_HOME/build-tools/37.0.0/apksigner" verify "$apk_out"

echo "==> Pronto: $apk_out"
