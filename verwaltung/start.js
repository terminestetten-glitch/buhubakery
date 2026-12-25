// Startet die Verwaltung und wacht darüber, dass nie eine stumme weisse Seite dasteht.
(function () {
  function meldung(titel, text, rat) {
    document.body.innerHTML =
      '<div class="anmeldung"><div class="anmeldung__karte">' +
      '<img class="anmeldung__logo" src="assets/buhu-klein.webp" alt="">' +
      '<h1>' + titel + '</h1><p>' + text + '</p><p>' + rat + '</p>' +
      '<button class="knopf knopf--haupt" data-neu-laden>Neu laden</button></div></div>';
  }

  document.addEventListener('click', function (ev) {
    if (ev.target.closest('[data-neu-laden]')) location.reload();
  });

  // Direkt als Datei geöffnet: der Browser lädt die Bausteine dann nicht.
  if (location.protocol === 'file:') {
    meldung('So geht die Seite nicht auf', 'Du hast die Datei direkt geöffnet.',
      'Bitte im Browser die Adresse der Verwaltung eingeben.');
    return;
  }

  // Notbremse: startet die Anwendung nach 12 Sekunden nicht, etwas sagen.
  setTimeout(function () {
    if (window.__buhuGestartet) return;
    meldung('Die Seite konnte nicht starten', 'Die Bausteine der Anwendung wurden nicht geladen.',
      'Internetverbindung prüfen und die Seite neu laden.');
  }, 12000);
})();
