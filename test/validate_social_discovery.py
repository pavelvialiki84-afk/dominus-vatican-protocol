"""Check published sitemap sharing metadata and nine-language reading links."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, unquote
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
LANGS = {"en", "de", "fr", "it", "es", "ru", "nl", "pl", "pt-BR"}
class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.meta = {}
        self.ids = Counter()
        self.guide_langs = set()
        self.guides = {}
        self.current_guide = None
        self.links = []
        self.canon = []
        self.feed(path.read_text(encoding="utf-8"))
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids[a["id"]] += 1
        if tag == "meta" and a.get("property"):
            self.meta.setdefault(a["property"], []).append(a.get("content", ""))
        if tag == "meta" and a.get("name"):
            self.meta.setdefault(a["name"], []).append(a.get("content", ""))
        if tag == "link" and a.get("rel") == "canonical":
            self.canon.append(a.get("href"))
        if tag == "a":
            self.links.append(a)
        if tag == "article" and "club-guide" in a.get("class", "").split():
            self.current_guide = a.get("id")
            self.guides[self.current_guide] = 0
            self.guide_langs.add(a.get("lang"))
        if tag == "li" and self.current_guide:
            self.guides[self.current_guide] += 1
    def handle_endtag(self, tag):
        if tag == "article":
            self.current_guide = None

sitemap = ET.parse(ROOT / "sitemap.xml")
urls = [e.text for e in sitemap.findall("{*}url/{*}loc")]
for url in urls:
    file = unquote(urlparse(url).path.strip("/")) or "index.html"
    page = Page(ROOT / file)
    for prop in ("og:type", "og:title", "og:description", "og:url", "og:image"):
        vals = page.meta.get(prop, [])
        assert len(vals) == 1 and vals[0].strip(), (file, prop, vals)
    assert page.meta["og:url"][0].rstrip("/") == url.rstrip("/"), (file, page.meta["og:url"])
    image = urlparse(page.meta["og:image"][0])
    if image.hostname in ("dominusbooks.com", "www.dominusbooks.com"):
        assert (ROOT / unquote(image.path.lstrip("/"))).is_file(), (file, image.path)
club = Page(ROOT / "readers-club.html")
assert club.guide_langs == LANGS, club.guide_langs
assert len(club.guides) == 9 and all(n == 4 for n in club.guides.values()), club.guides
for guide in club.guides:
    assert club.ids[guide] == 1
    assert any(a.get("href") == "#" + guide for a in club.links), guide
for file in ("index (1).html", "index (2).html", "index (3).html", "index.html (2).html", "index.html.html"):
    page = Page(ROOT / file)
    assert page.canon == ["https://dominusbooks.com/"], file
    assert "noindex" in page.meta.get("robots", [""])[0], file
print(f"PASS: {len(urls)} sitemap social cards, nine discussion guides, and five legacy home aliases")

# Verify the homepage's main navigation and the nine-language teaser journey.
from re import search, DOTALL
home_html = (ROOT / "index.html").read_text(encoding="utf-8")
nav = search(r'<nav class="lang"[^>]*>(.*?)</nav>', home_html, flags=DOTALL).group(1)
class LangLinks(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.langs = set()
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("a", "article") and a.get("lang"):
            self.langs.add(a["lang"])
assert LangLinks(nav).langs == LANGS
teaser = home_html.split('id="future-file"', 1)[1].split('</section>', 1)[0]
assert LangLinks(teaser).langs == LANGS
for href in ("dominus-volume1-it.html#sample", "dominus-volumen1-es.html#sample", "dominus-tom1-pl.html#rozdzial-1", "dominus-volume1-pt-br.html#capitulo-1"):
    assert f'href="{href}"' in teaser, href
    file, fragment = href.split("#")
    assert Page(ROOT / file).ids[fragment] == 1, href
print("PASS: nine homepage languages and four direct excerpt routes")

# Each native-language share link resolves to one stable book card.
hub = Page(ROOT / "read.html")
for lang in LANGS:
    fragment = "read-" + lang.lower()
    assert hub.ids[fragment] == 1, fragment
    assert any(a.get("href") == "#" + fragment and a.get("lang") == lang for a in hub.links), fragment
assert any(a.get("href") == "read.html" for a in Page(ROOT / "index.html").links)
print("PASS: nine shareable reading-language anchors")
