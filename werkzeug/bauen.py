#!/usr/bin/env python3
"""Baut index.html (Englisch) und de.html (Deutsch) aus einer Vorlage. Aufruf: python3 werkzeug/bauen.py"""
import json, math, pathlib, random, html
ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://spersecolt-pixel.github.io/rumms-support/"   # bei eigener Domain hier ändern
STORE = "https://apps.apple.com/app/id6851404157"

EN = dict(lang="en", file="", title="Rumms: Demolition Puzzle", desc="Drag. Slide. Rumms! Paint whole floors and bring the building down. Play four walls right here in your browser. Free for iPhone.",
  help="Help", help_url="support.html", other="Deutsch", other_url="de.html", other_lang="de", privacy="Privacy", privacy_url="privacy.html", imprint="Legal notice", imprint_url="imprint.html",
  h1="Slide.<br>Rumms!", lead="Klecks slides until something stops him, and paints as he goes. Fill a floor and it comes crashing down.", get="Get it on the App Store", play="Play here", qr="Scan with your iPhone",
  gamelabel="Playable mini version of Rumms. Drag, or use the arrow keys.", again="Restart wall", tap="Tap to play",
  won="Building down!", wontext="The app has endless new walls that adjust to how you play.", replay="Play again", stuck="Dead end!", stucktext="There is nothing new left to paint here.", retry="Try again",
  t2="All 4 sides must go", p2="When one wall is down, the building turns to the next. After the last one, the whole thing collapses. New walls are built right on your iPhone and get harder as you get better.",
  t3="New every day", pill3="5 new walls", p3="The Daily Challenge is the same for everyone. Beat your best score of the day and send it to your friends.",
  t4="Meet the crew", p4="Every wall earns XP, and XP brings new characters. There are 16 of them, plus seasonal guests.",
  fair=["ads", "in-app purchases", "accounts", "tracking"], fairp="Rumms is free and works offline. It is a hobby project by Nils Köhler.",
  t5="Bring down the house!", need="For iPhone, iOS 17+",
  game=dict(hints=[["Hi, I'm Klecks! Drag to the right.", "Floor full, floor falls! Now left."], ["I slide until something stops me.", "Paint the whole floor!"], ["Crash! I smash whatever I land on."], ["Last wall! Then it all comes down."]], boom=["Rumms!", "Double Rumms!", "Triple Rumms!", "MEGA RUMMS!"], chain="Chain ×#!", crash="Crash!"))
DE = dict(lang="de", file="de.html", title="Rumms: Schiebepuzzle", desc="Schieb. Rumms! Streich ganze Etagen und bring das Haus zum Einsturz. Spiel vier Wände direkt hier im Browser. Kostenlos für iPhone.",
  help="Hilfe", help_url="hilfe.html", other="English", other_url="./", other_lang="en", privacy="Datenschutz", privacy_url="datenschutz.html", imprint="Impressum", imprint_url="impressum.html",
  h1="Schieb.<br>Rumms!", lead="Klecks rutscht, bis ihn etwas stoppt, und streicht dabei die Wand. Ist eine Etage voll, kracht sie herunter.", get="Im App Store laden", play="Hier spielen", qr="Mit dem iPhone scannen",
  gamelabel="Spielbare Mini-Version von Rumms. Ziehen oder Pfeiltasten benutzen.", again="Wand neu starten", tap="Tippen und spielen",
  won="Haus ist weg!", wontext="In der App warten immer neue Wände, die sich deinem Können anpassen.", replay="Nochmal spielen", stuck="Sackgasse!", stucktext="Hier gibt es nichts Neues mehr zu streichen.", retry="Nochmal",
  t2="Alle 4 Seiten weg", p2="Ist eine Wand abgerissen, dreht sich das Haus zur nächsten. Nach der letzten stürzt alles ein. Neue Wände entstehen direkt auf deinem iPhone und werden schwerer, je besser du wirst.",
  t3="Täglich neu", pill3="5 neue Wände", p3="Die Daily Challenge ist für alle gleich. Überbiete deinen Bestwert des Tages und schick ihn deinen Freunden.",
  t4="Hol dir die Truppe", p4="Jede Wand bringt XP, und mit XP kommen neue Figuren dazu. Es gibt 16 davon und dazu Gäste zu jeder Saison.",
  fair=["Werbung", "In-App-Käufe", "Konten", "Tracking"], fairp="Rumms ist kostenlos und läuft offline. Es ist ein Hobbyprojekt von Nils Köhler.",
  t5="Reiß das Haus ab!", need="Für iPhone ab iOS 17",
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

CREW = [(1, "1.000", 1), (2, "3.000", 2), (3, "7.000", 3), (4, "13.000", 4), (5, "21.000", 5), (6, "32.000", 6), (7, "46.000", 7)]

def page(t):
    de = t["lang"] == "de"
    e = html.escape
    # Deutsche Besucher landen von selbst auf Deutsch; wer hier auf „English" tippt, bleibt auf Englisch.
    jump = "" if de else "<script>if(/^de/i.test(navigator.language)&&!document.referrer.startsWith(location.origin))location.replace('de.html')</script>"
    crew = "".join(f'<li><img src="bilder/figur{n}.png" alt="" width="240" height="288" loading="lazy"><i style="--n:{h}"></i><span>{xp if de else xp.replace(".", ",")}<small>XP</small></span></li>' for n, xp, h in CREW)
    return f'''<!doctype html>
<html lang="{t["lang"]}"><head><meta charset="utf-8">{jump}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t["title"]}</title><meta name="description" content="{e(t["desc"])}">
<meta name="apple-itunes-app" content="app-id=6851404157"><meta name="theme-color" content="#F26A4B">
<link rel="canonical" href="{BASE}{t["file"]}"><link rel="alternate" hreflang="en" href="{BASE}"><link rel="alternate" hreflang="de" href="{BASE}de.html"><link rel="alternate" hreflang="x-default" href="{BASE}">
<meta property="og:type" content="website"><meta property="og:title" content="{t["title"]}"><meta property="og:description" content="{e(t["desc"])}"><meta property="og:url" content="{BASE}{t["file"]}"><meta property="og:image" content="{BASE}bilder/vorschau.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png"><link rel="stylesheet" href="stil.css"></head><body>
<header class="hero brick band">
<nav><a class="home" href="{t["file"] or "./"}"><img src="icon.png" alt="" width="44" height="44">Rumms</a><a href="{t["help_url"]}">{t["help"]}</a><a href="{t["other_url"]}" lang="{t["other_lang"]}" hreflang="{t["other_lang"]}">{t["other"]}</a></nav>
<div class="top"><div><div class="klecks"><div class="trail"></div>{klecks()}</div>
<h1>{t["h1"]}</h1><p class="lead">{t["lead"]}</p>
<div class="cta"><a class="btn" href="{STORE}">{t["get"]}</a><a class="btn w play" href="#spiel">{t["play"]}</a><div class="qr"><img src="bilder/qr.svg" alt="" width="84" height="84">{t["qr"]}</div></div></div>
<div class="game" id="spiel" data-state="play" data-text="{e(json.dumps(t["game"], ensure_ascii=False))}">
<canvas tabindex="0" role="application" aria-label="{e(t["gamelabel"])}"></canvas>
<div class="hud"><button class="again" aria-label="{t["again"]}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M18 2.5v4.6h-4.6"/></svg></button><div class="tiles"><i></i><i></i><i></i><i></i></div></div>
<div class="hint" aria-live="polite"></div>
<div class="start"><button class="btn go">{t["tap"]}</button></div>
<div class="over stuck"><b>{t["stuck"]}</b><p>{t["stucktext"]}</p><button class="btn retry">{t["retry"]}</button></div>
<div class="over won"><b>{t["won"]}</b><p>{t["wontext"]}</p><a class="btn" href="{STORE}">{t["get"]}</a><button class="btn w replay">{t["replay"]}</button></div>
</div></div></header>
<main>
<section class="teal split band"><div><h2>{t["t2"]}</h2><p>{t["p2"]}</p></div><div class="phone"><img src="bilder/{t["lang"]}-dreh.jpg" alt="" width="552" height="1200" loading="lazy"></div></section>
<section class="night split band"><div><h2>{t["t3"]}</h2><span class="pill">{t["pill3"]}</span><p>{t["p3"]}</p></div><div class="phone"><img src="bilder/{t["lang"]}-daily.jpg" alt="" width="552" height="1200" loading="lazy"></div></section>
<section class="crew band"><h2>{t["t4"]}</h2><p>{t["p4"]}</p><ol class="stairs" aria-label="XP">{crew}</ol><div class="floor"></div></section>
<section class="fair band"><div class="zero">0</div><div><ul>{"".join(f"<li>{x}</li>" for x in t["fair"])}</ul><p>{t["fairp"]}</p></div></section>
<section class="last brick band"><h2>{t["t5"]}</h2><a class="btn" href="{STORE}">{t["get"]}</a><span class="pill">{t["need"]}</span></section>
</main>
<footer class="band"><span>© 2026 Nils Köhler</span><a href="{t["help_url"]}">{t["help"]}</a><a href="{t["privacy_url"]}">{t["privacy"]}</a><a href="{t["imprint_url"]}">{t["imprint"]}</a></footer>
<script src="spiel.js"></script></body></html>
'''

for t in (EN, DE): (ROOT / (t["file"] or "index.html")).write_text(page(t))
