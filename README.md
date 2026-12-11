# norikoyamaguchi.jp

Japanisch-sprachige Künstlerwebsite von Noriko Yamaguchi. Gegenstück: norikoyamaguchi.com (eigenes Repository, gleicher Aufbau).

Statische Seite ohne Build-Schritt. GitHub Pages veröffentlicht die Dateien direkt aus dem Branch.

## Struktur

```
index.html              Seite (Kopfbereich mit Titel, Beschreibung, SEO-Angaben)
content/content.json    Alle Listen, Links und Bildangaben
slideshow/              Bilder der Slideshow
assets/css/style.css    Layout
assets/js/main.js       Slideshow, Listen, Navigation
assets/fonts/           Schriften (WOFF2, SIL Open Font License)
assets/icons/           Social-Icons (Simple Icons, CC0)
404.html, robots.txt, sitemap.xml, CNAME, .nojekyll
en/, jp/, works.html    Weiterleitungen der alten Adressen
```

## Slideshow

- Bilder als `slide-01.jpg`, `slide-02.jpg`, `slide-03.jpg` … in `slideshow/` ablegen. Lückenlos nummerieren, Endung `.jpg`.
- Die Seite erkennt die Anzahl selbst. Die Zählung endet beim ersten fehlenden Bild.
- `slide-01.jpg` ist auch das Vorschaubild beim Teilen.
- Bildangaben in `content/content.json` unter `captions`, pro Dateiname: `exhibition`, `year`, `photographer`. Leere Felder entfallen.
- Bildgröße: lange Kante etwa 2400 px, JPG-Qualität etwa 80.

## Texte

- Listen, Social-Links, E-Mail und Bildangaben: `content/content.json`.
- Seitentitel und Beschreibung für Suchmaschinen: im Kopfbereich von `index.html` (`<title>`, `description`, `og:title`, `og:description`).

## Schriften

Die Schriften sind auf einen festen Zeichenvorrat zugeschnitten.
Japanisch: Kana, Satzzeichen und alle Kanji der JIS-Stufe 1 (rund 3.000 gebräuchliche Zeichen). Seltene Kanji außerhalb davon erscheinen in einer Systemschrift.

## Deploy

1. Settings → Pages → Source: **Deploy from a branch**, Branch `main`, Ordner `/ (root)`.
2. Custom domain: `norikoyamaguchi.jp` (steht bereits in der Datei `CNAME`), danach **Enforce HTTPS**.

## DNS für norikoyamaguchi.jp

| Typ | Wert |
|---|---|
| A | 185.199.108.153 |
| A | 185.199.109.153 |
| A | 185.199.110.153 |
| A | 185.199.111.153 |
| AAAA | 2606:50c0:8000::153 |
| AAAA | 2606:50c0:8001::153 |
| AAAA | 2606:50c0:8002::153 |
| AAAA | 2606:50c0:8003::153 |

`www`: CNAME auf `<github-benutzername>.github.io`. MX-Einträge (E-Mail) bleiben unverändert.
Quelle: docs.github.com, „Managing a custom domain for your GitHub Pages site“.

## SEO

- Eine Sprache pro Domain, `canonical` auf die eigene Domain, `hreflang` en/ja plus `x-default` (→ norikoyamaguchi.com).
- Sprachumschalter ist ein Link zur anderen Domain.
- `sitemap.xml`, `robots.txt`, strukturierte Daten (schema.org Person), Open Graph.
- Nach dem Livegang beide Domains in der Google Search Console anmelden und die Sitemap einreichen.
