#!/usr/bin/env python3
"""Render the same Ginza reception links into both static design proposals."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = (ROOT / "portrait/index.html", ROOT / "reception/index.html")
PHONE = "03-3545-8000"
TEL = "tel:" + PHONE.replace("-", "")
FORM = "https://docs.google.com/forms/d/e/1FAIpQLSf3v5bXimBLv24unMcRZiY8LXs3pv3y4reW_pS_yhkE4bviDQ/viewform"
ARROW = '<i class="contact-arrow" aria-hidden="true"></i>'

PARTS = {
    "visit": f'''<a href="{TEL}">銀座院の受付に電話　{PHONE} <span aria-hidden="true">↗</span></a>
<a href="{FORM}">お問い合わせフォーム <span aria-hidden="true">↗</span></a>''',
    "top": f'''<nav class="contact-strip" aria-label="銀座院の予約・お問い合わせ">
  <div class="contact-strip-inner">
    <span class="contact-desk-name">銀座院 受付</span>
    <a class="strip-phone" href="{TEL}"><span>電話予約</span><b>{PHONE}</b></a>
    <a class="strip-form" href="{FORM}">お問い合わせフォーム {ARROW}</a>
  </div>
</nav>''',
    "dock": f'''<nav class="contact-dock" aria-label="銀座院の予約・お問い合わせ">
  <a href="{TEL}"><small>電話で予約</small><b>{PHONE}</b></a>
  <a class="dock-form" href="{FORM}">お問い合わせフォーム {ARROW}</a>
</nav>''',
    "end": f'''<section class="contact-end" id="contact" aria-labelledby="contact-heading">
  <h2 id="contact-heading">ご予約・お問い合わせ</h2>
  <p>初診のご予約はお電話で承ります。診療に関するご質問は、フォームからもお寄せいただけます。</p>
  <div class="contact-methods">
    <a class="end-phone" href="{TEL}"><small>銀座院の電話受付</small><span>{PHONE}</span></a>
    <a class="end-form" href="{FORM}"><span>お問い合わせフォーム</span>{ARROW}</a>
  </div>
</section>''',
}


def render(source):
    for name, fragment in PARTS.items():
        start = "<!-- shared-contact-" + name + " -->"
        end = "<!-- /shared-contact-" + name + " -->"
        pattern = re.escape(start) + "(?:.*?" + re.escape(end) + ")?"
        if source.count(start) != 1:
            raise ValueError("Expected exactly one " + start)
        source = re.sub(pattern, lambda _: start + "\n" + fragment + "\n" + end, source, flags=re.S)
    return source


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    changes = {}
    for page in PAGES:
        previous = page.read_text()
        content = render(previous)
        if content != previous:
            changes[page] = content
    if args.check and changes:
        parser.exit(1, "Shared contact markup is out of date: " + ", ".join(map(str, changes)) + "\n")
    for page, content in changes.items():
        page.write_text(content)


if __name__ == "__main__":
    main()
