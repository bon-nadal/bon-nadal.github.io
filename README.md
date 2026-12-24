# Bon Nadal

Felicitació de Nadal interactiva en català: un poble del Pirineu a les fosques que s'encén a cops de campana. Al tercer toc, els llums de les finestres pugen al cel i hi escriuen «Bon Nadal».

| De part de | Adreça |
|---|---|
| Maria Leonor i Josep | <https://bon-nadal.github.io/> |
| Josep | <https://bon-nadal.github.io/josep/> |
| Maria Leonor | <https://bon-nadal.github.io/maria-leonor/> |

## Estat

- Publicades amb GitHub Pages (gratuït), des de la branca `main` de `bon-nadal/bon-nadal.github.io`. No queda res pendent.
- L'adreça ve del nom de l'organització de GitHub, `bon-nadal`, creada el 24/12/2026 perquè no hi surti cap nom d'usuari.
- Les adreces d'abans (`xeanhort.github.io/bon-nadal/…`) ja s'havien compartit, i el repositori `xeanhort/bon-nadal` les envia a les noves. S'ha de mantenir fins al 15/01/2027; llavors es pot esborrar, i deixaran de funcionar.
- Les tres són iguals, llevat dels noms i del verb en singular.
- L'enllaç enviat per WhatsApp es veu com una felicitació: una imatge amb «Bon Nadal» i la signatura, el títol «Bon Nadal! 🎄» i una frase que convida a obrir-la.
- No tenen botó de compartir. Al final només hi ha «Torna-hi», a baix a la dreta.
- El text és fix: no hi ha cap formulari ni es desa cap dada de qui les visita.
- Porten `noindex`: s'hi arriba amb l'enllaç, no pels cercadors.
- El vídeo vertical (1080×1920), amb els dos noms, no és al repositori: `~/Videos/bon-nadal.mp4`, a cactus10.

## Fitxers

| Fitxer | Què hi ha |
|---|---|
| `index.html` | Text, estils i botons de la versió de tots dos. És l'única pàgina que s'edita a mà |
| `josep/`, `maria-leonor/` | Les variants d'un sol nom. Les genera `variants.py` |
| `poble.js` | El dibuix, l'animació i el so, tot generat amb codi i sense biblioteques. El comparteixen les tres |
| `targeta.jpg` (una a cada carpeta) | Imatge de 1200×630 que surt a WhatsApp |
| `variants.py` | Refà les variants i les imatges |
| `fonts/` | Lletra Young Serif, amb llicència OFL (`fonts/OFL.txt`) |

## Canvis habituals

- **Noms i missatge:** a `index.html`, blocs `#intro` i `#wish`, i les etiquetes del `<head>`. Després, `python3 variants.py targetes` refà les variants i les imatges (cal Firefox i ImageMagick). Si no troba una de les frases que ha de canviar, s'atura i diu quina és.
- **Una altra variant:** afegeix la carpeta i el nom a `VARIANTS`, a `variants.py`.
- **Vista de WhatsApp:** els textos són a `og:title` i `og:description`, i l'adreça, a `og:url` i `og:image` (`variants.py` la passa a les variants). La imatge és la mateixa pàgina amb `?targeta` al final de l'adreça.
- **WhatsApp encara ensenya la vista antiga:** la té desada. Amb `?1` al final de l'enllaç la torna a carregar.
- **Text del cel:** a `poble.js`, funció `writeSky()`.
- **Provar-ho en local:** `python3 -m http.server 0 --bind 127.0.0.1` dins d'aquesta carpeta (el `0` tria un port lliure).
- **Publicar:** `git push`. Les pàgines s'actualitzen en un minut, més o menys.
- **Retirar-les:** `gh api -X DELETE repos/bon-nadal/bon-nadal.github.io/pages`, o esborrar el repositori.
