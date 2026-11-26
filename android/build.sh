#!/usr/bin/env bash
# Builds the wadi WebView APK. Needs: JRE, Android build-tools 34 (aapt2, d8, zipalign, apksigner),
# android.jar (platform 34) and ecj (or javac). Provide your own keystore; it is NOT in this repo.
# Usage: BT=/path/build-tools JAR=/path/android.jar KS=/path/signing.keystore ALIAS=wadi ./build.sh
set -e
mkdir -p out/cls
$BT/aapt2 compile --dir res -o out/res.zip
$BT/aapt2 link -o out/base.apk -I $JAR --manifest AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 34 --version-code 3 --version-name 1.0.2 out/res.zip --java out/gen
java -jar ${ECJ:-ecj.jar} -8 -nowarn -cp $JAR -d out/cls src/com/instinct/wadi/MainActivity.java out/gen/com/instinct/wadi/R.java
$BT/d8 --lib $JAR --min-api 24 --output out out/cls/com/instinct/wadi/*.class
cp out/base.apk out/unsigned.apk && zip -q -j out/unsigned.apk out/classes.dex
$BT/zipalign -f -p 4 out/unsigned.apk out/aligned.apk
$BT/apksigner sign --ks $KS --ks-key-alias ${ALIAS:-wadi} --out out/wadi.apk out/aligned.apk
echo built out/wadi.apk
