#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/opt/android-sdk}}"
BT="${SDK}/build-tools/35.0.0"
ANDROID_JAR="${SDK}/platforms/android-35/android.jar"

BUILD="${ROOT}/build"
OUT="${ROOT}/out"
KEYSTORE="${OPTINA_KEYSTORE:-${ROOT}/optina-release.jks}"
KEY_ALIAS="${OPTINA_KEY_ALIAS:-optina}"
KEY_PASS="${OPTINA_KEY_PASS:?Set OPTINA_KEY_PASS in your environment before building.}"

rm -rf "${BUILD}"
mkdir -p "${BUILD}/res_compiled" "${BUILD}/gen" "${BUILD}/obj" "${BUILD}/dex" "${OUT}"

python3 "${ROOT}/prepare_assets.py"

echo "==> Compiling resources with aapt2"
"${BT}/aapt2" compile --dir "${ROOT}/res" -o "${BUILD}/res_compiled/res.zip"

echo "==> Linking resources & assets with aapt2"
"${BT}/aapt2" link \
  -o "${BUILD}/unsigned.apk" \
  -I "${ANDROID_JAR}" \
  --manifest "${ROOT}/AndroidManifest.xml" \
  -A "${ROOT}/assets" \
  --java "${BUILD}/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 35 \
  --version-code 6 \
  --version-name "1.3.2" \
  -R "${BUILD}/res_compiled/res.zip" \
  --auto-add-overlay

echo "==> Compiling Java sources"
javac --release 11 \
  -classpath "${ANDROID_JAR}" \
  -d "${BUILD}/obj" \
  "${ROOT}/src/com/jakobwrites/optinarule/MainActivity.java" \
  "${ROOT}/src/com/jakobwrites/optinarule/ShareImageProvider.java" \
  $(find "${BUILD}/gen" -name '*.java')

echo "==> Converting bytecode to DEX with d8"
"${BT}/d8" \
  --release \
  --min-api 24 \
  --lib "${ANDROID_JAR}" \
  --output "${BUILD}/dex" \
  $(find "${BUILD}/obj" -name '*.class')

echo "==> Adding classes.dex to APK"
(cd "${BUILD}/dex" && zip -q -u "${BUILD}/unsigned.apk" classes.dex)

echo "==> Aligning APK with zipalign"
"${BT}/zipalign" -p -f -v 4 "${BUILD}/unsigned.apk" "${BUILD}/aligned.apk" >/dev/null

if [ ! -f "${KEYSTORE}" ]; then
  echo "==> Generating release signing key at ${KEYSTORE}"
  keytool -genkeypair -noprompt \
    -keystore "${KEYSTORE}" \
    -alias "${KEY_ALIAS}" \
    -keyalg RSA -keysize 2048 -validity 9125 \
    -storepass "${KEY_PASS}" -keypass "${KEY_PASS}" \
    -dname "CN=Optina Rule, OU=App, O=jakobwrites, L=Gregory, ST=MI, C=US"
fi

echo "==> Signing APK with apksigner"
APK_OUT="${OUT}/optina-reading-plan.apk"
"${BT}/apksigner" sign \
  --ks "${KEYSTORE}" \
  --ks-key-alias "${KEY_ALIAS}" \
  --ks-pass "pass:${KEY_PASS}" \
  --key-pass "pass:${KEY_PASS}" \
  --out "${APK_OUT}" \
  "${BUILD}/aligned.apk"

echo "==> Verifying APK signature"
"${BT}/apksigner" verify --verbose --print-certs "${APK_OUT}"

echo "==> Inspecting APK badging"
"${BT}/aapt2" dump badging "${APK_OUT}" | head -n 20

ls -lh "${APK_OUT}"
