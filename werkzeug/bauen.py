#!/usr/bin/env python3
"""Baut index.html (Englisch) und de.html (Deutsch) aus einer Vorlage. Aufruf: python3 werkzeug/bauen.py"""
import json, math, pathlib, random, html
ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://rumms.nils-koehler.com/"   # bei eigener Domain hier ändern
PROVIDER = "129959782"   # Anbieternummer aus App Store Connect › Analytics › Kampagnen
def store(ct): return "https://apps.apple.com/app/apple-store/id6851404157" + (f"?pt={PROVIDER}&ct={ct}&mt=8" if PROVIDER else "")

EN = dict(lang="en", file="", title="Rumms: Demolition Puzzle for iPhone, no ads", desc="Free slide puzzle for iPhone: no ads, no purchases, works offline. Paint whole floors and bring the building down. Try four walls right here in your browser.",
  help="Help", help_url="support.html", other="Deutsch", other_url="de.html", other_lang="de", privacy="Privacy", privacy_url="privacy.html", imprint="Legal notice", imprint_url="imprint.html",
  h1="Slide.<br>Rumms!", lead="Klecks slides until something stops him, and paints as he goes. Fill a floor and it comes crashing down.", get="Get it on the App Store", qr="Scan with your iPhone or iPad",
  gamelabel="Playable mini version of Rumms. Drag, or use the arrow keys.", again="Restart wall", tap="Tap to play",
  won="Building down!", wontext="The app has endless new walls that adjust to how you play.", replay="Play again", stuck="Dead end!", stucktext="There is nothing new left to paint here.", retry="Try again",
  t2="All 4 sides must go", p2="When one wall is down, the building turns to the next. After the last one, the whole thing collapses. The walls get harder as you get better.",
  t3="New every day", pill3="5 walls a day, 16 characters", p3="The Daily Challenge is the same for everyone. Beat your best score of the day and send it to your friends.",
  play3="Play today's in your browser", p4="And there is a whole crew to play with.", crew="The 16 characters",
  fair=["ads", "in-app purchases", "accounts", "tracking"], fairp="Rumms is free and works offline.",
  t6="Good to know", faq=[
    ("What kind of game is Rumms?", "A slide puzzle. You drag Klecks across the wall of a building, he slides until something stops him and paints the wall. Every full floor comes crashing down. Clear all four sides and the building collapses."),
    ("Is Rumms really free?", "Yes. No ads, no in-app purchases, no subscription and no account."),
    ("Does it work without internet?", "Yes, completely. The levels and the Daily Challenge are created on your iPhone."),
    ("How does the Daily Challenge work?", "Every day there are five new walls, the same for everyone. You can replay them as often as you like to beat your best score of the day."),
    ("Does Rumms collect data?", "No. Your progress stays on your iPhone."),
    ("Which devices does it run on?", "iPhone and iPad with iOS or iPadOS 17 or later, in English and German. There is no Android version.")],
  t5="Bring down the house!", need="iPhone and iPad, iOS 17+",
  game=dict(hints=[["Hi, I'm Klecks! Drag to the right.", "Floor full, floor falls! Now left."], ["I slide until something stops me.", "Paint the whole floor!"], ["Crash! I smash whatever I land on."], ["Last wall! Then it all comes down."]], boom=["Rumms!", "Double Rumms!", "Triple Rumms!", "MEGA RUMMS!"], chain="Chain ×#!", crash="Crash!"))
DE = dict(lang="de", file="de.html", title="Rumms: Schiebepuzzle fürs iPhone, ohne Werbung", desc="Kostenloses Schiebepuzzle fürs iPhone: ohne Werbung, ohne Käufe, auch offline. Streich ganze Etagen und bring das Haus zum Einsturz. Spiel vier Wände direkt hier im Browser.",
  help="Hilfe", help_url="hilfe.html", other="English", other_url="./", other_lang="en", privacy="Datenschutz", privacy_url="datenschutz.html", imprint="Impressum", imprint_url="impressum.html",
  h1="Schieb.<br>Rumms!", lead="Klecks rutscht, bis ihn etwas stoppt, und streicht dabei die Wand. Ist eine Etage voll, kracht sie herunter.", get="Im App Store laden", qr="Mit iPhone oder iPad scannen",
  gamelabel="Spielbare Mini-Version von Rumms. Ziehen oder Pfeiltasten benutzen.", again="Wand neu starten", tap="Tippen und spielen",
  won="Haus ist weg!", wontext="In der App warten immer neue Wände, die sich deinem Können anpassen.", replay="Nochmal spielen", stuck="Sackgasse!", stucktext="Hier gibt es nichts Neues mehr zu streichen.", retry="Nochmal",
  t2="Alle 4 Seiten weg", p2="Ist eine Wand abgerissen, dreht sich das Haus zur nächsten. Nach der letzten stürzt alles ein. Die Wände werden schwerer, je besser du wirst.",
  t3="Täglich neu", pill3="5 Wände am Tag, 16 Figuren", p3="Die Daily Challenge ist für alle gleich. Überbiete deinen Bestwert des Tages und schick ihn deinen Freunden.",
  play3="Heute im Browser spielen", p4="Und zum Spielen gibt es eine ganze Truppe.", crew="Die 16 Figuren",
  fair=["Werbung", "In-App-Käufe", "Konten", "Tracking"], fairp="Rumms ist kostenlos und läuft offline.",
  t6="Gut zu wissen", faq=[
    ("Was für ein Spiel ist Rumms?", "Ein Schiebepuzzle. Du ziehst Klecks über die Wand eines Hauses, er rutscht, bis ihn etwas stoppt, und streicht dabei die Wand. Jede volle Etage kracht herunter. Sind alle vier Seiten weg, stürzt das Haus ein."),
    ("Ist Rumms wirklich kostenlos?", "Ja. Keine Werbung, keine In-App-Käufe, kein Abo und kein Konto."),
    ("Funktioniert es ohne Internet?", "Ja, komplett. Die Level und die Daily Challenge entstehen direkt auf deinem iPhone."),
    ("Wie funktioniert die Daily Challenge?", "Jeden Tag gibt es fünf neue Wände, für alle dieselben. Du kannst sie beliebig oft spielen, um deinen Bestwert des Tages zu schlagen."),
    ("Sammelt Rumms Daten?", "Nein. Dein Spielstand bleibt auf deinem iPhone."),
    ("Auf welchen Geräten läuft es?", "Auf iPhone und iPad ab iOS 17 oder iPadOS 17, auf Deutsch und Englisch. Eine Android-Version gibt es nicht.")],
  t5="Reiß das Haus ab!", need="iPhone und iPad ab iOS 17",
  game=dict(hints=[["Hi, ich bin Klecks! Zieh nach rechts.", "Etage voll, Etage fällt! Jetzt nach links."], ["Ich rutsche, bis mich etwas stoppt.", "Mach die ganze Etage bunt!"], ["Krach! Worauf ich lande, das geht kaputt."], ["Letzte Wand! Dann fällt das ganze Haus."]], boom=["Rumms!", "Doppel-Rumms!", "Dreifach-Rumms!", "MEGA-RUMMS!"], chain="Kette ×#!", crash="Krach!"))

def klecks():
    rnd = random.Random(7)
    star = "152,10 204,52 268,32 288,84 356,88 332,142 384,176 334,212 362,268 288,268 276,330 212,298 160,336 128,292 56,308 66,256 4,240 40,196 14,136 68,118 64,52 128,60"
    bits = ""
    for i in range(20):
        a = i / 20 * math.tau + rnd.uniform(-.1, .1); r = rnd.uniform(150, 205); s = rnd.uniform(11, 24)
        x, y = 195 + math.cos(a) * r, 175 + math.sin(a) * r * .86
        col = ["#FFC62B", "#0B7F7E", "#FFDFB0", "#2B1B36", "#12A5A0"][i % 5]
        bits += f'<g><rect x="{x:.0f}" y="{y:.0f}" width="{s:.0f}" height="{s*.76:.0f}" rx="2" fill="{col}" transform="rotate({rnd.randint(-40,40)} {x:.0f} {y:.0f})"/></g>'
    return f'''<svg viewBox="0 0 390 345" aria-hidden="true"><path fill="#2B1B36" d="M{star.replace(" ", "L")}z"/><g class="bits">{bits}</g><g class="face"><g transform="translate(75 22) scale(2.4)">
<circle cx="50" cy="74" r="45" fill="#fff"/><circle cx="50" cy="74" r="40" fill="#DA7518"/><path fill="#FF8A1F" d="M50 34A40 40 0 0 0 16.9 96.4A40 40 0 0 0 80.6 48.3A40 40 0 0 0 50 34z"/>
<g fill="#fff"><ellipse cx="35" cy="75" rx="11" ry="12"/><ellipse cx="65" cy="75" rx="11" ry="12"/></g><g id="augen" fill="#2B1B36"><ellipse cx="36" cy="75.5" rx="6" ry="6.5"/><ellipse cx="66" cy="75.5" rx="6" ry="6.5"/></g>
<path d="M41.3 92.2A9 9 0 0 0 58.7 92.2" fill="none" stroke="#2B1B36" stroke-width="4" stroke-linecap="round"/><path fill="#FFC62B" d="M18 48a32 32 0 0 1 64 0z"/><rect x="10" y="44" width="80" height="9" rx="4.5" fill="#F0A714"/><rect x="44" y="12" width="12" height="34" rx="5" fill="#FFE08A"/></g></g></svg>'''

# Alle 16 Figuren, gezeichnet wie in der App (Rumms/Art.swift).
def poly(pts, c): return f'<path fill="{c}" d="M{"L".join(f"{x} {y}" for x, y in pts)}z"/>'
def bar(x, y, w, h, r, c): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
HATS = {
  "helmet": '<path fill="#FFC62B" d="M18 48a32 32 0 0 1 64 0z"/>' + bar(10, 44, 80, 9, 4.5, "#F0A714") + bar(44, 12, 12, 34, 5, "#FFE08A"),
  "sprout": bar(47, 14, 6, 26, 3, "#3F7F2B") + '<g fill="#4FA035"><ellipse cx="34" cy="15" rx="16" ry="9"/><ellipse cx="66" cy="11" rx="16" ry="9"/></g>',
  "cap": '<path fill="#3557E0" d="M18 48a30 30 0 0 1 60 0z"/>' + bar(46, 42, 52, 9, 4.5, "#233DAE"),
  "bow": poly([(50, 30), (18, 12), (18, 46)], "#E93D74") + poly([(50, 30), (82, 12), (82, 46)], "#E93D74") + bar(42, 21, 16, 17, 6, "#B92558"),
  "horns": poly([(18, 52), (12, 10), (42, 38)], "#2B1B36") + poly([(82, 52), (88, 10), (58, 38)], "#2B1B36"),
  "party": poly([(26, 44), (50, 0), (74, 44)], "#12A5A0") + poly([(35, 28), (43, 13), (68, 33), (74, 44), (71, 44)], "#FFC62B"),
  "halo": '<ellipse cx="50" cy="17.5" rx="26" ry="7.5" fill="none" stroke="#FFC62B" stroke-width="7"/>',
  "crown": poly([(22, 48), (18, 12), (36, 28), (50, 6), (64, 28), (82, 12), (78, 48)], "#E93D74") + bar(21, 40, 58, 10, 4, "#B92558"),
}
CREW = [("FF8A1F", "helmet"), ("7CC243", "sprout"), ("5AB4F2", "cap"), ("FF9CC2", "bow"), ("D93A3A", "horns"), ("A77BE8", "party"), ("FFFFFF", "halo"), ("FFC62B", "crown"),
        ("5FD3B0", "bow"), ("8A6A9C", "helmet"), ("F2503B", "sprout"), ("57496B", "horns"), ("F7E3B5", "cap"), ("BFEAF5", "halo"), ("F56BD0", "party"), ("3557E0", "crown")]
def figur(color, hat):
    shade = "#" + "".join(f"{round(int(color[i:i+2], 16) * .86):02X}" for i in (0, 2, 4))
    return (f'<svg viewBox="0 0 100 120"><circle cx="50" cy="74" r="45" fill="#fff"/><circle cx="50" cy="74" r="40" fill="{shade}"/><path fill="#{color}" d="M50 34A40 40 0 0 0 16.9 96.4A40 40 0 0 0 80.6 48.3A40 40 0 0 0 50 34z"/>'
            '<g fill="#fff"><ellipse cx="35" cy="75" rx="11" ry="12"/><ellipse cx="65" cy="75" rx="11" ry="12"/></g><g fill="#2B1B36"><ellipse cx="36" cy="75.5" rx="6" ry="6.5"/><ellipse cx="66" cy="75.5" rx="6" ry="6.5"/></g>'
            f'<path d="M41.3 92.2A9 9 0 0 0 58.7 92.2" fill="none" stroke="#2B1B36" stroke-width="4" stroke-linecap="round"/>{HATS[hat]}</svg>')

# Am Computer steht überall der QR-Code, auf iPhone, iPad und anderen Handys der Knopf. iPads geben sich als Mac aus, haben aber einen Touchscreen.
DEVICE = "<script>if(!/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)&&!(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1))document.documentElement.classList.add('pc')</script>"
def get(t):
    link = html.escape(store("web-" + t["lang"]))
    return f'<a class="btn app" href="{link}">{t["get"]}</a><a class="qr" href="{link}"><img src="bilder/qr.svg" alt="" width="180" height="180"><b>{t["qr"]}</b></a>'

def page(t):
    de = t["lang"] == "de"
    e = html.escape
    # Deutsche Besucher landen von selbst auf Deutsch; wer hier auf „English" tippt, bleibt auf Englisch.
    jump = "" if de else "<script>if(/^de/i.test(navigator.language)&&!document.referrer.startsWith(location.origin))location.replace('de.html')</script>"
    rows = ["".join(figur(*c) for c in CREW[i:i + 8]) for i in (8, 0)]
    crew = f'<div class="crew" role="img" aria-label="{t["crew"]}"><div>{rows[0]}</div><div>{rows[1]}</div></div>'
    banner = f", affiliate-data=pt={PROVIDER}&amp;ct=web-banner&amp;mt=8" if PROVIDER else ""
    facts = {"@context": "https://schema.org", "@type": ["VideoGame", "MobileApplication"], "name": "Rumms: Schiebepuzzle" if de else "Rumms: Demolition Puzzle", "alternateName": "Rumms", "url": BASE + t["file"],
        "description": t["desc"], "image": BASE + "bilder/vorschau.jpg", "operatingSystem": "iOS 17", "applicationCategory": "GameApplication", "genre": "Puzzle", "gamePlatform": "iPhone", "playMode": "SinglePlayer",
        "inLanguage": ["en", "de"], "isAccessibleForFree": True, "installUrl": "https://apps.apple.com/app/id6851404157", "author": {"@type": "Person", "name": "Nils Köhler"}, "offers": {"@type": "Offer", "price": 0, "priceCurrency": "EUR"}}
    faq = "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in t["faq"])
    return f'''<!doctype html>
<html lang="{t["lang"]}"><head><meta charset="utf-8">{jump}{DEVICE}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t["title"]}</title><meta name="description" content="{e(t["desc"])}">
<meta name="apple-itunes-app" content="app-id=6851404157{banner}"><meta name="theme-color" content="#43304F">
<link rel="canonical" href="{BASE}{t["file"]}"><link rel="alternate" hreflang="en" href="{BASE}"><link rel="alternate" hreflang="de" href="{BASE}de.html"><link rel="alternate" hreflang="x-default" href="{BASE}">
<meta property="og:type" content="website"><meta property="og:title" content="{t["title"]}"><meta property="og:description" content="{e(t["desc"])}"><meta property="og:url" content="{BASE}{t["file"]}"><meta property="og:image" content="{BASE}bilder/vorschau.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="96x96" href="favicon-96.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="stylesheet" href="stil.css"><script type="application/ld+json">{json.dumps(facts, ensure_ascii=False)}</script></head><body>
<nav class="band"><a class="home" href="{t["file"] or "./"}"><img src="icon.png" alt="" width="44" height="44">Rumms</a><a href="{t["help_url"]}">{t["help"]}</a><a href="{t["other_url"]}" lang="{t["other_lang"]}" hreflang="{t["other_lang"]}">{t["other"]}</a></nav>
<header class="hero brick band">
<div class="top"><div><div class="klecks"><div class="trail"></div>{klecks()}</div>
<h1>{t["h1"]}</h1><p class="lead">{t["lead"]}</p>
<div class="cta">{get(t)}</div></div>
<div class="game" id="spiel" data-state="play" data-text="{e(json.dumps(t["game"], ensure_ascii=False))}">
<canvas tabindex="0" role="application" aria-label="{e(t["gamelabel"])}"></canvas>
<div class="hud"><button class="again" aria-label="{t["again"]}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M18 2.5v4.6h-4.6"/></svg></button><div class="tiles"><i></i><i></i><i></i><i></i></div></div>
<div class="hint" aria-live="polite"></div>
<div class="start"><button class="btn go">{t["tap"]}</button></div>
<div class="over stuck"><b>{t["stuck"]}</b><p>{t["stucktext"]}</p><button class="btn retry">{t["retry"]}</button></div>
<div class="over won"><b>{t["won"]}</b><p>{t["wontext"]}</p>{get(t)}<button class="btn w replay">{t["replay"]}</button></div>
</div></div></header>
<main>
<section class="teal split band"><div><h2>{t["t2"]}</h2><p>{t["p2"]}</p></div><div class="phone live" id="schau" data-state="play" data-text="{e(json.dumps(t["game"], ensure_ascii=False))}" aria-hidden="true"><canvas></canvas><div class="tiles"><i></i><i></i><i></i><i></i></div></div></section>
<section class="night split band"><div><h2>{t["t3"]}</h2><span class="pill">{t["pill3"]}</span><p>{t["p3"]} {t["p4"]}</p><a class="btn" href="daily-challenge">{t["play3"]}</a>{crew}</div><div class="phone"><img src="bilder/{t["lang"]}-daily.jpg" alt="" width="552" height="1200" loading="lazy"></div></section>
<section class="fair band"><div class="zero">0</div><div><ul>{"".join(f"<li>{x}</li>" for x in t["fair"])}</ul><p>{t["fairp"]}</p></div></section>
<section class="faq band"><h2>{t["t6"]}</h2>{faq}</section>
<section class="last brick band"><h2>{t["t5"]}</h2>{get(t)}<span class="pill">{t["need"]}</span></section>
</main>
<footer class="band"><span>© 2026 Nils Köhler</span><a href="{t["help_url"]}">{t["help"]}</a><a href="{t["privacy_url"]}">{t["privacy"]}</a><a href="{t["imprint_url"]}">{t["imprint"]}</a></footer>
<script src="spiel.js"></script></body></html>
'''

for t in (EN, DE): (ROOT / (t["file"] or "index.html")).write_text(page(t))
SUB = [("support.html", "hilfe.html"), ("privacy.html", "datenschutz.html"), ("imprint.html", "impressum.html")]
def url(a, en, de): return f'<url><loc>{BASE}{a}</loc><xhtml:link rel="alternate" hreflang="en" href="{BASE}{en}"/><xhtml:link rel="alternate" hreflang="de" href="{BASE}{de}"/></url>'
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(url(x, *p) for p in [("", "de.html")] + SUB for x in p) + f"\n<url><loc>{BASE}daily-challenge</loc></url>\n</urlset>\n")
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n")
