#!/usr/bin/env python3
"""Generate all static HTML pages and metadata for the Optina Rule reading app.

Layout theme: Editorial Split Masthead.
Source of truth: data/scripture.json (Berean Standard Bible, public domain).
Run from repo root:

    python3 scripts/build_site.py
"""

from __future__ import annotations

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTURE_PATH = ROOT / "data" / "scripture.json"
ASSET_VER = "6"

CROSS_MARK = """<svg class="masthead-cross" viewBox="0 0 64 104" aria-hidden="true" focusable="false">
            <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="5">
              <line x1="32" y1="4" x2="32" y2="100"/>
              <line x1="18.6" y1="16.4" x2="45.4" y2="16.4"/>
              <line x1="4.2" y1="33.7" x2="59.8" y2="33.7"/>
              <line x1="16.2" y1="71.6" x2="47.8" y2="79.2"/>
            </g>
          </svg>"""

HERO_PLATE_SVG = """          <svg viewBox="0 0 420 560" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Optina Monastery Orthodox cross emblem">
            <rect x="24" y="24" width="372" height="512" stroke="rgb(220, 184, 104)" stroke-width="1.6" opacity="0.88"/>
            <rect x="34" y="34" width="352" height="492" stroke="rgb(220, 184, 104)" stroke-width="0.9" opacity="0.55"/>
            <g fill="rgb(220, 184, 104)">
              <rect x="20" y="20" width="8" height="8" transform="rotate(45 24 24)"/>
              <rect x="392" y="20" width="8" height="8" transform="rotate(45 396 24)"/>
              <rect x="20" y="532" width="8" height="8" transform="rotate(45 24 536)"/>
              <rect x="392" y="532" width="8" height="8" transform="rotate(45 396 536)"/>
            </g>
            <text x="210" y="96" text-anchor="middle" fill="rgb(220, 184, 104)" font-family="Inter, sans-serif" font-size="11" font-weight="600" letter-spacing="4">OPTINA MONASTERY</text>
            <g stroke="rgb(232, 202, 130)" stroke-linecap="round" stroke-width="5.2">
              <line x1="210" y1="150" x2="210" y2="368"/>
              <line x1="179" y1="178" x2="241" y2="178"/>
              <line x1="146" y1="218" x2="274" y2="218"/>
              <line x1="174" y1="305" x2="246" y2="322"/>
            </g>
            <g opacity="0.82">
              <line x1="118" y1="422" x2="188" y2="422" stroke="rgb(220, 184, 104)" stroke-width="1"/>
              <rect x="205" y="417" width="10" height="10" fill="rgb(220, 184, 104)" transform="rotate(45 210 422)"/>
              <line x1="232" y1="422" x2="302" y2="422" stroke="rgb(220, 184, 104)" stroke-width="1"/>
            </g>
            <text x="210" y="468" text-anchor="middle" fill="rgb(246, 236, 218)" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="18">89 Days · 20 Kathismata</text>
            <text x="210" y="496" text-anchor="middle" fill="rgba(246, 236, 218, 0.72)" font-family="Inter, sans-serif" font-size="10" letter-spacing="2.4">BEREAN STANDARD BIBLE</text>
          </svg>"""


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def kathisma_range_label(k: dict) -> str:
    if k["lxx"] == k["bsb"]:
        return k["lxx"]
    return f'{k["lxx"]} LXX ({k["bsb"]} BSB)'


def render_verses(verses: list[dict]) -> str:
    return "\n".join(
        f'<p class="verse"><sup>{esc(v["v"])}</sup> {esc(v["t"])}</p>'
        for v in verses
    )


def render_chapters(chapters: list[dict], single_chapter_omit_h3: bool = False, use_display_title: bool = False) -> str:
    parts = []
    for ch in chapters:
        if not (single_chapter_omit_h3 and len(chapters) == 1):
            heading = ch.get("displayTitle", ch["title"]) if use_display_title else ch["title"]
            parts.append(f'<h3>{esc(heading)}</h3>')
        parts.append(render_verses(ch["verses"]))
    return "\n".join(parts)


def head_html(title: str, rel: str, description: str = "", noindex: bool = False, manifest: bool = False) -> str:
    meta_desc = f'  <meta name="description" content="{esc(description)}">\n' if description else ""
    meta_robots = '  <meta name="robots" content="noindex">\n' if noindex else ""
    link_manifest = f'  <link rel="manifest" href="{rel}manifest.webmanifest">\n' if manifest else ""
    return (
        "<!DOCTYPE html>\n"
        '<html lang="en">\n'
        "<head>\n"
        '  <meta charset="utf-8">\n'
        '  <meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f"  <title>{esc(title)}</title>\n"
        f"{meta_desc}"
        f"{meta_robots}"
        '  <meta name="theme-color" content="#8c3a2b">\n'
        f'  <link rel="icon" href="{rel}favicon.svg" type="image/svg+xml">\n'
        f"{link_manifest}"
        f'  <link rel="stylesheet" href="{rel}styles.css?v={ASSET_VER}">\n'
        f'  <script src="{rel}theme.js?v={ASSET_VER}"></script>\n'
        "</head>\n"
    )


def masthead_html(rel: str, active: str) -> str:
    def cur(key: str) -> str:
        return ' aria-current="page"' if active == key else ""

    today_href = f"{rel}days/day-1.html" if active == "home" else f"{rel}index.html"
    today_label = "Today’s Reading" if active == "home" else "Home"
    today_id = ' id="nav-today"' if active == "home" else ""
    return (
        '    <header class="masthead">\n'
        '      <div class="masthead-tools"></div>\n'
        '      <div class="masthead-brand">\n'
        f"        {CROSS_MARK}\n"
        f'        <a class="masthead-title" href="{rel}index.html">The Optina Rule</a>\n'
        "      </div>\n"
        '      <nav class="masthead-nav" aria-label="Primary navigation">\n'
        f'        <a{today_id} href="{today_href}"{cur("home")}>{today_label}</a>\n'
        f'        <a href="{rel}days/index.html"{cur("days")}>All 89 Days</a>\n'
        f'        <a href="{rel}kathismata/index.html"{cur("kathismata")}>Kathismata</a>\n'
        f'        <a href="{rel}notes.html"{cur("notes")}>My Notes</a>\n'
        f'        <a class="web-only" href="{rel}days/all.html"{cur("all")}>Full Text</a>\n'
        "      </nav>\n"
        "    </header>\n"
    )


def build_plan_meta_js(days: list[dict], kathismata: list[dict]) -> str:
    payload = {
        "days": {
            str(d["n"]): {"g": d["gospel"], "a": d["apostol"]}
            for d in days
        },
        "kathismata": {
            str(k["n"]): {"lxx": k["lxx"], "bsb": k["bsb"]}
            for k in kathismata
        },
    }
    encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    return (
        "/* Generated by scripts/build_site.py from data/scripture.json. */\n"
        f"window.OPTINA_META = {encoded};\n"
    )


def build_home(days: list[dict], kathismata: list[dict]) -> str:
    day_options = "\n".join(
        f'                <option value="{d["n"]}">Day {d["n"]} — {esc(d["gospel"])} · {esc(d["apostol"])}</option>'
        for d in days
    )
    k_options = "\n".join(
        f'                <option value="{k["n"]}">Kathisma {k["n"]} — {esc(kathisma_range_label(k))}</option>'
        for k in kathismata
    )
    k_items = []
    for k in kathismata:
        bsb_note = f'<span class="bsb-num">{esc(k["bsb"])} BSB</span>' if k["lxx"] != k["bsb"] else ""
        k_items.append(
            f'          <li><a href="kathismata/kathisma-{k["n"]}.html"><strong>K{k["n"]}</strong>'
            f'<span>{esc(k["lxx"])}{bsb_note}</span></a></li>'
        )
    kathisma_list_html = "\n".join(k_items)
    d1 = days[0]

    return (
        head_html(
            "The Optina Rule for Reading Scripture",
            rel="",
            description="Read the Optina Monastery daily Scripture rule offline: the New Testament every 89 days and one kathisma of the Psalter every day.",
            manifest=True,
        )
        + '<body data-page="home">\n'
        '  <a class="skip" href="#hero-headline">Skip to today’s reading</a>\n'
        '  <div class="page">\n'
        + masthead_html("", "home")
        + "    <main>\n"
        '      <section class="hero" aria-labelledby="hero-headline">\n'
        '        <div class="hero-lead">\n'
        '          <p id="hero-kicker" class="kicker">Daily Reading · Day 1 · Kathisma 1</p>\n'
        f'          <h1 id="hero-headline" class="hero-headline">{esc(d1["gospel"])} &amp; {esc(d1["apostol"])}</h1>\n'
        '          <p id="continue-meta" class="hero-deck">Paired with Kathisma 1 (Psalms 1–8).</p>\n'
        '          <p id="progress-line" class="progress-line" aria-live="polite"></p>\n\n'
        '          <div class="hero-cta-row">\n'
        '            <a id="continue-link" class="button" href="days/day-1.html">Open Day 1 →</a>\n'
        "          </div>\n\n"
        '          <div class="jump-row">\n'
        '            <div class="field">\n'
        '              <label for="day-jump">Jump to any day</label>\n'
        '              <select id="day-jump" name="day-jump">\n'
        f"{day_options}\n"
        "              </select>\n"
        "            </div>\n"
        '            <div class="field">\n'
        '              <label for="kathisma-jump">Jump to any kathisma</label>\n'
        '              <select id="kathisma-jump" name="kathisma-jump">\n'
        f"{k_options}\n"
        "              </select>\n"
        "            </div>\n"
        "          </div>\n\n"
        '          <details id="plan-details" class="plan-details">\n'
        '            <summary id="plan-summary">Set a start date (syncs 89-day &amp; 20-day cycles)</summary>\n'
        '            <form id="plan-form" class="plan-form-body">\n'
        '              <div class="fields">\n'
        '                <div class="field">\n'
        '                  <label for="plan-start-date">Start date</label>\n'
        '                  <input id="plan-start-date" name="start" type="date" required autocomplete="off">\n'
        '                  <p class="hint">Day 1 falls on this date and repeats every 89 days.</p>\n'
        "                </div>\n"
        '                <div class="field">\n'
        '                  <label for="plan-start-kathisma">Starting kathisma</label>\n'
        '                  <select id="plan-start-kathisma" name="kathisma" required>\n'
        f"{k_options}\n"
        "                  </select>\n"
        '                  <p class="hint">The Psalter cycles independently every 20 days.</p>\n'
        "                </div>\n"
        "              </div>\n"
        '              <div class="btn-row">\n'
        '                <button type="submit" class="button">Save start date</button>\n'
        '                <button type="button" id="plan-clear" class="button button-secondary" hidden>Clear start date</button>\n'
        "              </div>\n"
        '              <p id="plan-status" class="hint" role="status"></p>\n'
        "            </form>\n"
        "          </details>\n\n"
        '          <p class="hero-byline">Optina Monastery Rule · Berean Standard Bible · Saved on this device</p>\n'
        "        </div>\n\n"
        '        <figure class="hero-figure">\n'
        '          <div class="plate-frame">\n'
        f"{HERO_PLATE_SVG}\n"
        "          </div>\n"
        '          <figcaption class="hero-caption">The Optina Monastery rule reads the entire New Testament every 89 days and the Psalter every 20 days on two independent cycles.</figcaption>\n'
        "        </figure>\n"
        "      </section>\n\n"
        '      <section class="story-strip" aria-label="The three parts of the rule">\n'
        '        <article class="story-col">\n'
        '          <p class="kicker">01 · Gospels</p>\n'
        "          <h2>One chapter daily</h2>\n"
        "          <p>Matthew through John in order, one chapter each day—completing all four Gospels every 89 days, four times a year.</p>\n"
        "        </article>\n"
        '        <article class="story-col">\n'
        '          <p class="kicker">02 · Apostol</p>\n'
        "          <h2>Two chapters daily</h2>\n"
        "          <p>Acts through Revelation in order. Revelation 16–22 is read together on Day 83; Days 84–89 finish John while the Apostol is complete.</p>\n"
        "        </article>\n"
        '        <article class="story-col">\n'
        '          <p class="kicker">03 · Psalter</p>\n'
        "          <h2>One kathisma daily</h2>\n"
        "          <p>Twenty traditional divisions cycling every 20 days independently of the New Testament, with Septuagint (LXX) and BSB psalm numbers shown together.</p>\n"
        "        </article>\n"
        "      </section>\n\n"
        '      <section aria-labelledby="psalter-heading">\n'
        '        <div class="section-head">\n'
        '          <h2 id="psalter-heading">The Twenty Kathismata</h2>\n'
        '          <p class="section-note">Septuagint (LXX) numbering with BSB equivalents</p>\n'
        "        </div>\n"
        '        <ol class="kathismata">\n'
        f"{kathisma_list_html}\n"
        "        </ol>\n"
        "      </section>\n\n"
        '      <div class="offline-bar web-only">\n'
        '        <button type="button" id="offline-cache-btn" class="button button-secondary">Save all readings offline</button>\n'
        '        <p id="offline-status" class="hint" role="status">Pre-cache all 89 days and 20 kathismata in this browser.</p>\n'
        "      </div>\n"
        "    </main>\n\n"
        "    <footer>\n"
        '      <p>Scripture from the Berean Standard Bible, dedicated to the public domain. <a href="https://berean.bible/">berean.bible</a></p>\n'
        "      <p>Start date, progress, notes, and theme stay on this device.</p>\n"
        "    </footer>\n"
        "  </div>\n"
        f'  <script src="data/plan-meta.js?v={ASSET_VER}"></script>\n'
        f'  <script src="reader.js?v={ASSET_VER}"></script>\n'
        "</body>\n"
        "</html>\n"
    )


def build_notes_page() -> str:
    return (
        head_html("My Notes — Optina Rule", rel="", noindex=True)
        + '<body data-page="notes">\n'
        '  <a class="skip" href="#notes-main">Skip to notes</a>\n'
        '  <div class="page page-narrow">\n'
        + masthead_html("", "notes")
        + '    <main id="notes-main">\n'
        '      <div class="page-header">\n'
        '        <p class="kicker">Personal Journal</p>\n'
        "        <h1>My Notes</h1>\n"
        '        <p class="page-subtitle">Saved automatically on this device. Export or back up anytime.</p>\n'
        "      </div>\n"
        '      <div class="btn-row">\n'
        '        <button type="button" id="share-notes" class="button apk-only">Share notes</button>\n'
        '        <button type="button" id="export-md" class="button button-secondary web-only">Export Markdown</button>\n'
        '        <button type="button" id="export-json" class="button button-secondary web-only">Backup JSON</button>\n'
        '        <button type="button" id="copy-notes" class="button button-secondary">Copy all notes</button>\n'
        '        <label class="button button-secondary" for="import-json">Restore JSON<input id="import-json" type="file" accept=".json,application/json" class="visually-hidden"></label>\n'
        "      </div>\n"
        '      <p id="notes-io-status" class="hint" role="status"></p>\n'
        '      <p id="notes-empty" class="hero-deck">No notes saved yet. Open any reading day to write a note at the bottom of the page.</p>\n'
        '      <ol id="notes-list" class="notes-list"></ol>\n'
        "    </main>\n"
        "    <footer>\n"
        '      <p><a href="index.html">Home</a> · <a href="days/index.html">All 89 days</a></p>\n'
        "      <p>Notes stay on this device.</p>\n"
        "    </footer>\n"
        "  </div>\n"
        f'  <script src="data/plan-meta.js?v={ASSET_VER}"></script>\n'
        f'  <script src="reader.js?v={ASSET_VER}"></script>\n'
        "</body>\n"
        "</html>\n"
    )


def build_day_page(day: dict, kathismata: list[dict]) -> str:
    n = day["n"]
    prev_n = 89 if n == 1 else n - 1
    next_n = 1 if n == 89 else n + 1
    default_k = ((n - 1) % 20) + 1
    k = kathismata[default_k - 1]

    k_options = "\n".join(
        f'            <option value="{km["n"]}"{" selected" if km["n"] == default_k else ""}>Kathisma {km["n"]} — {esc(kathisma_range_label(km))}</option>'
        for km in kathismata
    )

    gospel_html = render_chapters(day["gospelChapters"], single_chapter_omit_h3=True)
    if day["apostolChapters"]:
        apostol_html = render_chapters(day["apostolChapters"], single_chapter_omit_h3=False)
    else:
        apostol_html = '<p class="apostol-done">The Apostol cycle finished on Day 83. Continue with the Gospel and Psalter through Day 89.</p>'

    psalter_body = render_chapters(k["chapters"], single_chapter_omit_h3=False, use_display_title=True)
    k_label = kathisma_range_label(k)
    subtitle = f'{day["gospel"]} · {day["apostol"]} · Kathisma {default_k}'

    nav_inner = (
        f'<a class="nav-prev" href="day-{prev_n}.html">← Day {prev_n}</a>'
        '<a href="index.html">All 89 days</a>'
        f'<a class="nav-next" href="day-{next_n}.html">Day {next_n} →</a>'
    )

    return (
        head_html(f"Day {n} — Optina Rule", rel="../", noindex=True)
        + f'<body data-page="day" data-day="{n}" data-default-kathisma="{default_k}">\n'
        '  <a class="skip" href="#reading">Skip to the reading</a>\n'
        '  <div class="page page-narrow">\n'
        + masthead_html("../", "days")
        + '    <main id="reading">\n'
        '      <div class="page-header">\n'
        f'        <p class="kicker">Day {n} of 89 · Optina Rule</p>\n'
        f"        <h1>Day {n}</h1>\n"
        f'        <p id="day-subtitle" class="page-subtitle">{esc(subtitle)}</p>\n'
        f'        <nav class="day-nav" aria-label="Day navigation">{nav_inner}</nav>\n'
        '        <nav class="section-jump" aria-label="Jump to section">\n'
        '          <a href="#gospel">Gospel</a>\n'
        '          <a href="#apostol">Apostol</a>\n'
        '          <a href="#psalter">Psalter</a>\n'
        '          <a href="#notes-section">Notes</a>\n'
        "        </nav>\n"
        "      </div>\n"
        '      <section id="gospel" class="reading">\n'
        f'        <h2><span class="kind">Gospel</span> {esc(day["gospel"])}</h2>\n'
        f"{gospel_html}\n"
        "      </section>\n"
        '      <section id="apostol" class="reading">\n'
        f'        <h2><span class="kind">Apostol</span> {esc(day["apostol"])}</h2>\n'
        f"{apostol_html}\n"
        "      </section>\n"
        '      <section id="psalter" class="reading">\n'
        f'        <h2 id="psalter-heading"><span class="kind">Psalter</span> Kathisma {default_k} · {esc(k_label)}</h2>\n'
        '        <div class="kathisma-switcher">\n'
        '          <label for="kathisma-select">Psalter cycle</label>\n'
        '          <select id="kathisma-select" name="kathisma" aria-label="Choose kathisma">\n'
        f"{k_options}\n"
        "          </select>\n"
        "        </div>\n"
        '        <div id="psalter-body">\n'
        f"{psalter_body}\n"
        "        </div>\n"
        "      </section>\n"
        '      <section id="notes-section" class="notes" aria-labelledby="notes-heading">\n'
        '        <h2 id="notes-heading">Notes</h2>\n'
        '        <form id="notes-form">\n'
        '          <label for="notes">For Day ' + str(n) + '</label>\n'
        '          <textarea id="notes" name="notes" autocomplete="off" placeholder="Write here. Saved automatically on this device."></textarea>\n'
        '          <div class="notes-actions">\n'
        '            <button type="submit" class="button">Save note</button>\n'
        '            <a href="../notes.html">View all notes</a>\n'
        "          </div>\n"
        '          <p id="notes-status" class="hint" role="status"></p>\n'
        "        </form>\n"
        "      </section>\n"
        '      <div class="day-nav-bottom">\n'
        f'        <button type="button" id="done-btn" class="done-btn" aria-pressed="false">Mark Day {n} read</button>\n'
        f'        <nav class="day-nav" aria-label="Bottom day navigation">{nav_inner}</nav>\n'
        "      </div>\n"
        "    </main>\n"
        "    <footer>\n"
        '      <p>Scripture from the Berean Standard Bible, dedicated to the public domain. <a href="https://berean.bible/">berean.bible</a></p>\n'
        '      <p><a href="../index.html">Home</a> · <a href="index.html">All days</a> · <a href="../kathismata/index.html">Kathismata</a> · <a href="../notes.html">My notes</a></p>\n'
        "    </footer>\n"
        "  </div>\n"
        f'  <script src="../data/plan-meta.js?v={ASSET_VER}"></script>\n'
        f'  <script src="../reader.js?v={ASSET_VER}"></script>\n'
        f'  <script src="../share.js?v={ASSET_VER}"></script>\n'
        "</body>\n"
        "</html>\n"
    )


def build_days_index(days: list[dict]) -> str:
    items = []
    for d in days:
        n = d["n"]
        default_k = ((n - 1) % 20) + 1
        items.append(
            f'        <li data-day="{n}"><a href="day-{n}.html">'
            f'<span class="when">Day {n}</span>'
            f'<span class="pericope">{esc(d["gospel"])} · {esc(d["apostol"])} · K{default_k}</span>'
            "</a></li>"
        )
    list_html = "\n".join(items)
    return (
        head_html("All 89 Days — Optina Rule", rel="../", noindex=True)
        + '<body data-page="days-index">\n'
        '  <a class="skip" href="#day-list">Skip to day list</a>\n'
        '  <div class="page page-narrow">\n'
        + masthead_html("../", "days")
        + "    <main>\n"
        '      <div class="page-header">\n'
        '        <p class="kicker">New Testament Cycle</p>\n'
        "        <h1>All 89 Days</h1>\n"
        '        <p class="page-subtitle">Gospels and Apostol in order; Kathisma cycles independently every 20 days.</p>\n'
        '        <p id="days-progress" class="progress-line"></p>\n'
        "      </div>\n"
        '      <div class="filter-box">\n'
        '        <label for="day-filter">Filter by day or book</label>\n'
        '        <input id="day-filter" type="search" placeholder="e.g. Matthew, Romans, Revelation, 42" autocomplete="off">\n'
        "      </div>\n"
        '      <ol id="day-list" class="day-list">\n'
        f"{list_html}\n"
        "      </ol>\n"
        "    </main>\n"
        "    <footer>\n"
        '      <p><a href="../index.html">Home</a> · <a href="../kathismata/index.html">All 20 kathismata</a></p>\n'
        "      <p>Berean Standard Bible (public domain)</p>\n"
        "    </footer>\n"
        "  </div>\n"
        f'  <script src="../data/plan-meta.js?v={ASSET_VER}"></script>\n'
        f'  <script src="../reader.js?v={ASSET_VER}"></script>\n'
        "</body>\n"
        "</html>\n"
    )


def build_kathismata_index(kathismata: list[dict]) -> str:
    items = []
    for k in kathismata:
        bsb_note = f'<span class="bsb-num">{esc(k["bsb"])} BSB</span>' if k["lxx"] != k["bsb"] else ""
        items.append(
            f'        <li><a href="kathisma-{k["n"]}.html"><strong>K{k["n"]}</strong>'
            f'<span>{esc(k["lxx"])}{bsb_note}</span></a></li>'
        )
    list_html = "\n".join(items)
    return (
        head_html("The Twenty Kathismata — Optina Rule", rel="../", noindex=True)
        + '<body data-page="kathismata-index">\n'
        '  <div class="page page-narrow">\n'
        + masthead_html("../", "kathismata")
        + "    <main>\n"
        '      <div class="page-header">\n'
        '        <p class="kicker">20-Day Psalter Cycle</p>\n'
        "        <h1>The Twenty Kathismata</h1>\n"
        '        <p class="page-subtitle">Traditional Septuagint (LXX) psalm numbering with Berean Standard Bible (BSB) equivalents.</p>\n'
        "      </div>\n"
        '      <ol class="kathismata">\n'
        f"{list_html}\n"
        "      </ol>\n"
        "    </main>\n"
        "    <footer>\n"
        '      <p>Scripture from the Berean Standard Bible, dedicated to the public domain. <a href="https://berean.bible/">berean.bible</a></p>\n'
        '      <p><a href="../index.html">Home</a> · <a href="../days/index.html">All 89 days</a></p>\n'
        "    </footer>\n"
        "  </div>\n"
        "</body>\n"
        "</html>\n"
    )


def build_kathisma_page(k: dict) -> str:
    n = k["n"]
    prev_n = 20 if n == 1 else n - 1
    next_n = 1 if n == 20 else n + 1
    label = kathisma_range_label(k)
    body_html = render_chapters(k["chapters"], single_chapter_omit_h3=False, use_display_title=True)
    nav_inner = (
        f'<a class="nav-prev" href="kathisma-{prev_n}.html">← Kathisma {prev_n}</a>'
        '<a href="index.html">All 20</a>'
        f'<a class="nav-next" href="kathisma-{next_n}.html">Kathisma {next_n} →</a>'
    )
    return (
        head_html(f"Kathisma {n} — Optina Rule", rel="../", noindex=True)
        + f'<body data-page="kathisma" data-kathisma="{n}">\n'
        '  <a class="skip" href="#psalter">Skip to the psalms</a>\n'
        '  <div class="page page-narrow">\n'
        + masthead_html("../", "kathismata")
        + "    <main>\n"
        '      <div class="page-header">\n'
        f'        <p class="kicker">Psalter · Kathisma {n} of 20</p>\n'
        f"        <h1>Kathisma {n}</h1>\n"
        f'        <p class="page-subtitle">{esc(label)}</p>\n'
        f'        <nav class="day-nav" aria-label="Kathisma navigation">{nav_inner}</nav>\n'
        "      </div>\n"
        '      <section id="psalter" class="reading">\n'
        f'        <h2><span class="kind">Psalter</span> Kathisma {n} · {esc(label)}</h2>\n'
        '        <div id="psalter-body">\n'
        f"{body_html}\n"
        "        </div>\n"
        "      </section>\n"
        '      <div class="day-nav-bottom">\n'
        f'        <nav class="day-nav" aria-label="Bottom kathisma navigation">{nav_inner}</nav>\n'
        "      </div>\n"
        "    </main>\n"
        "    <footer>\n"
        '      <p>Scripture from the Berean Standard Bible, dedicated to the public domain. <a href="https://berean.bible/">berean.bible</a></p>\n'
        '      <p><a href="../index.html">Home</a> · <a href="../days/index.html">All 89 days</a> · <a href="index.html">Kathismata</a></p>\n'
        "    </footer>\n"
        "  </div>\n"
        f'  <script src="../reader.js?v={ASSET_VER}"></script>\n'
        f'  <script src="../share.js?v={ASSET_VER}"></script>\n'
        "</body>\n"
        "</html>\n"
    )


def build_all_html(days: list[dict], kathismata: list[dict]) -> str:
    toc_items = "\n".join(
        f'        <li><a href="#day-{d["n"]}">{d["n"]}</a></li>'
        for d in days
    )
    day_blocks = []
    for d in days:
        n = d["n"]
        default_k = ((n - 1) % 20) + 1
        k = kathismata[default_k - 1]
        k_label = kathisma_range_label(k)
        gospel_html = render_chapters(d["gospelChapters"], single_chapter_omit_h3=True)
        if d["apostolChapters"]:
            apostol_html = render_chapters(d["apostolChapters"], single_chapter_omit_h3=False)
        else:
            apostol_html = '<p class="apostol-done">Apostol complete.</p>'
        psalter_html = render_chapters(k["chapters"], single_chapter_omit_h3=False, use_display_title=True)
        day_blocks.append(
            f'      <article id="day-{n}" class="all-day">\n'
            '        <div class="all-day-head">\n'
            f'          <p class="kicker">Day {n} of 89</p>\n'
            f'          <h2>Day {n}</h2>\n'
            f'          <p class="all-day-meta">{esc(d["gospel"])} · {esc(d["apostol"])} · Kathisma {default_k}</p>\n'
            "        </div>\n"
            '        <section class="reading">\n'
            f'          <h2><span class="kind">Gospel</span> {esc(d["gospel"])}</h2>\n'
            f"{gospel_html}\n"
            "        </section>\n"
            '        <section class="reading">\n'
            f'          <h2><span class="kind">Apostol</span> {esc(d["apostol"])}</h2>\n'
            f"{apostol_html}\n"
            "        </section>\n"
            '        <section class="reading">\n'
            f'          <h2><span class="kind">Psalter</span> Kathisma {default_k} · {esc(k_label)}</h2>\n'
            f"{psalter_html}\n"
            "        </section>\n"
            '        <p class="back-top"><a href="#top">↑ Top</a></p>\n'
            "      </article>"
        )

    return (
        head_html("Full Reading Text (89 Days) — Optina Rule", rel="../", noindex=True)
        + '<body id="top" data-page="all">\n'
        '  <a class="skip" href="#day-1">Skip to Day 1</a>\n'
        '  <div class="page page-narrow">\n'
        + masthead_html("../", "all")
        + "    <main>\n"
        '      <div class="page-header">\n'
        '        <p class="kicker">Complete Reading Document</p>\n'
        "        <h1>All 89 Days</h1>\n"
        '        <p class="page-subtitle">Berean Standard Bible (public domain) · LXX &amp; BSB psalm numbers shown.</p>\n'
        "      </div>\n"
        '      <nav aria-label="Jump to day">\n'
        '        <ol class="all-toc">\n'
        f"{toc_items}\n"
        "        </ol>\n"
        "      </nav>\n"
        + "\n".join(day_blocks)
        + "\n    </main>\n"
        "    <footer>\n"
        '      <p>Scripture from the Berean Standard Bible, dedicated to the public domain. <a href="https://berean.bible/">berean.bible</a></p>\n'
        '      <p><a href="#top">↑ Top</a> · <a href="../index.html">Home</a> · <a href="index.html">All 89 days</a></p>\n'
        "    </footer>\n"
        "  </div>\n"
        "</body>\n"
        "</html>\n"
    )


def main() -> None:
    data = json.loads(SCRIPTURE_PATH.read_text(encoding="utf-8"))
    days = data["days"]
    kathismata = data["kathismata"]
    if len(days) != 89 or len(kathismata) != 20:
        raise SystemExit(f"Unexpected data counts: {len(days)} days, {len(kathismata)} kathismata")

    (ROOT / "data" / "plan-meta.js").write_text(build_plan_meta_js(days, kathismata), encoding="utf-8", newline="\n")
    (ROOT / "index.html").write_text(build_home(days, kathismata), encoding="utf-8", newline="\n")
    (ROOT / "notes.html").write_text(build_notes_page(), encoding="utf-8", newline="\n")

    days_dir = ROOT / "days"
    days_dir.mkdir(exist_ok=True)
    (days_dir / "index.html").write_text(build_days_index(days), encoding="utf-8", newline="\n")
    for d in days:
        (days_dir / f'day-{d["n"]}.html').write_text(build_day_page(d, kathismata), encoding="utf-8", newline="\n")
    (days_dir / "all.html").write_text(build_all_html(days, kathismata), encoding="utf-8", newline="\n")

    k_dir = ROOT / "kathismata"
    k_dir.mkdir(exist_ok=True)
    (k_dir / "index.html").write_text(build_kathismata_index(kathismata), encoding="utf-8", newline="\n")
    for k in kathismata:
        (k_dir / f'kathisma-{k["n"]}.html').write_text(build_kathisma_page(k), encoding="utf-8", newline="\n")

    print(
        f"Generated Editorial Split Masthead site: index.html, notes.html, data/plan-meta.js, "
        f"{len(days)} day pages + days/index.html + days/all.html, "
        f"and {len(kathismata)} kathisma pages + kathismata/index.html."
    )


if __name__ == "__main__":
    main()
