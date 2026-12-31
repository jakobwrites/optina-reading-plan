#!/usr/bin/env python3
"""Prepare web assets and mipmap icons for the Optina Rule Android APK."""

from __future__ import annotations

import shutil
from pathlib import Path
from PIL import Image, ImageDraw

APK = Path(__file__).resolve().parent
REPO = APK.parent
WWW = APK / "assets" / "www"


def generate_icons() -> None:
    densities = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    bg = (0x7A, 0x1F, 0x2B, 255)
    fg = (0xF4, 0xEF, 0xE4, 255)

    for folder, size in densities.items():
        scale = 4
        s = size * scale
        img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        radius = int(round(s * (6 / 64)))
        draw.rounded_rectangle([(0, 0), (s - 1, s - 1)], radius=radius, fill=bg)

        def pt(x: float, y: float) -> tuple[float, float]:
            return (x / 64.0 * s, y / 64.0 * s)

        width = max(1, int(round(3.4 / 64.0 * s)))
        segments = [
            ((32, 8), (32, 56)),
            ((25, 16), (39, 16)),
            ((16, 24), (48, 24)),
            ((23, 42), (41, 48)),
        ]
        r_cap = width / 2.0
        for (x1, y1), (x2, y2) in segments:
            p1, p2 = pt(x1, y1), pt(x2, y2)
            draw.line([p1, p2], fill=fg, width=width)
            for cx, cy in (p1, p2):
                draw.ellipse([cx - r_cap, cy - r_cap, cx + r_cap, cy + r_cap], fill=fg)

        out = img.resize((size, size), Image.Resampling.LANCZOS)
        dest_dir = APK / "res" / folder
        dest_dir.mkdir(parents=True, exist_ok=True)
        out.save(dest_dir / "ic_launcher.png", format="PNG")


def copy_assets() -> None:
    root_files = [
        "index.html",
        "notes.html",
        "styles.css",
        "theme.js",
        "reader.js",
        "share.js",
        "favicon.svg",
    ]
    for name in root_files:
        shutil.copy2(REPO / name, WWW / name)

    dst_data = WWW / "data"
    dst_data.mkdir(parents=True, exist_ok=True)
    shutil.copy2(REPO / "data" / "plan-meta.js", dst_data / "plan-meta.js")

    dst_fonts = WWW / "fonts"
    dst_fonts.mkdir(parents=True, exist_ok=True)
    active_fonts = [
        "cormorant-garamond-normal-600.woff2",
        "newsreader-normal-400-600.woff2",
        "newsreader-italic-400-600.woff2",
        "inter-normal-400-600.woff2",
    ]
    for font_name in active_fonts:
        shutil.copy2(REPO / "fonts" / font_name, dst_fonts / font_name)

    # Copy all 89 day pages + index.html; omit 2.6 MB all.html from the APK.
    dst_days = WWW / "days"
    dst_days.mkdir(parents=True, exist_ok=True)
    day_count = 0
    for src in sorted((REPO / "days").glob("*.html")):
        if src.name == "all.html":
            continue
        shutil.copy2(src, dst_days / src.name)
        day_count += 1

    dst_k = WWW / "kathismata"
    dst_k.mkdir(parents=True, exist_ok=True)
    k_count = 0
    for src in sorted((REPO / "kathismata").glob("*.html")):
        shutil.copy2(src, dst_k / src.name)
        k_count += 1

    print(f"Prepared {day_count} files in assets/www/days/ and {k_count} files in assets/www/kathismata/")


def main() -> None:
    if WWW.exists():
        shutil.rmtree(WWW)
    WWW.mkdir(parents=True, exist_ok=True)

    generate_icons()
    copy_assets()
    print("Prepared assets/www and mipmap icons cleanly.")


if __name__ == "__main__":
    main()
