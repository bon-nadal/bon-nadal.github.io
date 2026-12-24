# Bon Nadal

Felicitació de Nadal interactiva en català: un poble del Pirineu a les fosques que s'encén a cops de campana. Al tercer toc, els llums de les finestres pugen al cel i hi escriuen «Bon Nadal».

**Adreça:** <https://xeanhort.github.io/bon-nadal/>

## Estat

- Publicada el 23/12/2026 amb GitHub Pages (gratuït), des de la branca `main`. No queda res pendent.
- No té botó de compartir. Al final només hi ha «Torna-hi», a baix a la dreta.
- El text és fix: no hi ha cap formulari ni es desa cap dada de qui la visita.
- Porta `noindex`: s'hi arriba amb l'enllaç, no pels cercadors.
- El vídeo vertical (1080×1920) no és al repositori: `~/Videos/bon-nadal.mp4`, a cactus10.

## Fitxers

| Fitxer | Què hi ha |
|---|---|
| `index.html` | Text, estils i botons |
| `poble.js` | El dibuix, l'animació i el so, tot generat amb codi i sense biblioteques |
| `og.jpg` | Imatge que surt en enviar l'enllaç |
| `fonts/` | Lletra Young Serif, amb llicència OFL (`fonts/OFL.txt`) |

## Canvis habituals

- **Noms i missatge:** a `index.html`, blocs `#intro` i `#wish`, i les etiquetes `<title>` i `og:title`.
- **Text del cel:** a `poble.js`, funció `writeSky()`.
- **Provar-ho en local:** `python3 -m http.server 0 --bind 127.0.0.1` dins d'aquesta carpeta (el `0` tria un port lliure).
- **Publicar:** `git push`. La pàgina s'actualitza en un minut, més o menys.
- **Retirar-la:** `gh api -X DELETE repos/xeanhort/bon-nadal/pages`, o esborrar el repositori.
