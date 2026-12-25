# SPDX-License-Identifier: AGPL-3.0-or-later
# Western Ways With Sona. Copyright (C) 2026 Carol and Josh (jhdrummer3).
{ lib, stdenv, gjs, gtk3, gobject-introspection, wrapGAppsHook3, gst_all_1, at-spi2-core
, gsettings-desktop-schemas, python3, espeak-ng, procps, nodejs }:

stdenv.mkDerivation {
  pname = "western-ways-with-sona";
  version = "1.1.0";
  src = lib.cleanSource ./.;
  nativeBuildInputs = [ wrapGAppsHook3 gobject-introspection nodejs ];
  buildInputs = [ gjs gtk3 at-spi2-core gsettings-desktop-schemas gst_all_1.gstreamer gst_all_1.gst-plugins-base gst_all_1.gst-plugins-good ];
  dontBuild = true;
  doCheck = true;
  checkPhase = ''
    runHook preCheck
    node tests/test_ranch.js
    runHook postCheck
  '';
  installPhase = ''
    runHook preInstall
    d=$out/share/western-ways-with-sona
    mkdir -p $d/www $d/linux $out/bin
    cp www/sounds.js www/story.js www/seasons.js www/ranch.js $d/www/
    cp linux/main.js linux/makesounds.js linux/speak_helper.py linux/app_voices.py $d/linux/
    cat > $out/bin/western-ways-with-sona <<SH
    #!${stdenv.shell}
    exec ${gjs}/bin/gjs $d/linux/main.js "\$@"
    SH
    chmod +x $out/bin/western-ways-with-sona
    install -Dm644 data/org.sona.WesternWays.desktop $out/share/applications/org.sona.WesternWays.desktop
    install -Dm644 data/org.sona.WesternWays.svg $out/share/icons/hicolor/scalable/apps/org.sona.WesternWays.svg
    runHook postInstall
  '';
  preFixup = ''
    gappsWrapperArgs+=(--prefix PATH : ${lib.makeBinPath [ python3 espeak-ng procps gjs ]})
  '';
  meta = {
    description = "Western Ways With Sona: an Old West role-playing story for blind and sighted players";
    license = lib.licenses.agpl3Plus;
    mainProgram = "western-ways-with-sona";
    platforms = lib.platforms.linux;
  };
}
