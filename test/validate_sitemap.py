#!/usr/bin/env python3
"""Validate multilingual sitemap and canonical page declarations."""
from pathlib import Path
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

ROOT = "https://dominusbooks.com/"
PAGES = {"en":("index.html",ROOT),
         "de":("dominus-band1-de.html",ROOT+"dominus-band1-de.html"),
         "fr":("dominus-volume1-fr.html",ROOT+"dominus-volume1-fr.html"),
         "it":("dominus-volume1-it.html",ROOT+"dominus-volume1-it.html"),
         "es":("dominus-volumen1-es.html",ROOT+"dominus-volumen1-es.html"),
         "ru":("dominus-kniga1-ru.html",ROOT+"dominus-kniga1-ru.html"),
         "nl":("dominus-deel1-nl.html",ROOT+"dominus-deel1-nl.html"),
         "pl":("dominus-tom1-pl.html",ROOT+"dominus-tom1-pl.html"),
         "pt-BR":("dominus-volume1-pt-br.html",ROOT+"dominus-volume1-pt-br.html")}
NS={"s":"http://www.sitemaps.org/schemas/sitemap/0.9",
    "x":"http://www.w3.org/1999/xhtml"}
class HeadLinks(HTMLParser):
    def __init__(self):
        super().__init__();self.links=[];self.lang=None
    def handle_starttag(self,tag,attrs):
        if tag=="link":self.links.append(dict(attrs))
        if tag=="html":self.lang=dict(attrs).get("lang")

root=ET.parse("sitemap.xml").getroot()
entries=root.findall("s:url",NS)
found={entry.findtext("s:loc",namespaces=NS):entry for entry in entries}
assert len(found)==len(entries),"duplicate sitemap URLs"
for language,(filename,url) in PAGES.items():
    assert url in found,f"URL missing from sitemap: {url}"
    entry=found[url]
    hrefs={(alt.attrib.get("hreflang"),alt.attrib.get("href")) for alt in entry.findall("x:link",NS)}
    expected={(lang,langurl) for lang,(_,langurl) in PAGES.items()} | {("x-default",ROOT)}
    assert expected==hrefs and len(entry.findall("x:link",NS))==len(expected),f"Missing/mismatched/duplicate hreflang links in sitemap for {language}"
    parser=HeadLinks();parser.feed(Path(filename).read_text(encoding="utf-8"))
    assert parser.lang==language,f"{filename}: incorrect document language"
    canonical=[a.get("href") for a in parser.links if a.get("rel")=="canonical"]
    assert canonical==[url],f"{filename}: incorrect canonical"
    alternates={(a.get("hreflang"),a.get("href")) for a in parser.links if a.get("rel")=="alternate"}
    assert alternates==expected and sum(a.get("rel")=="alternate" for a in parser.links)==len(expected),f"{filename}: hreflang links differ from sitemap or contain duplicates"
AUTHOR = {"en":("author.html",ROOT+"author.html"),
          "de":("autor-de.html",ROOT+"autor-de.html"),
          "fr":("auteur-fr.html",ROOT+"auteur-fr.html"),
          "it":("autore-it.html",ROOT+"autore-it.html"),
          "es":("autor-es.html",ROOT+"autor-es.html"),
          "ru":("autor-ru.html",ROOT+"autor-ru.html")}
auth_expected = {(language,url) for language,(_,url) in AUTHOR.items()} | {("x-default",ROOT+"author.html")}
for language,(filename,url) in AUTHOR.items():
    assert url in found, f"Author URL missing: {url}"
    entry=found[url]
    actual={(node.attrib.get("hreflang"),node.attrib.get("href")) for node in entry.findall("x:link",NS)}
    assert actual==auth_expected, f"Wrong author hreflang in sitemap for {language}"
    parser=HeadLinks()
    parser.feed(Path(filename).read_text(encoding="utf-8"))
    canonical=[tag.get("href") for tag in parser.links if tag.get("rel")=="canonical"]
    assert canonical==[url], f"Wrong canonical in {filename}"
    alts={(tag.get("hreflang"),tag.get("href")) for tag in parser.links if tag.get("rel")=="alternate"}
    assert alts==auth_expected, f"Wrong alternate pages in {filename}"
# Confirm that editorial and compliance pages are discoverable under canonical domain.
for filename in ("who-owns-the-truth.html", "analytics-privacy.html", "read.html", "editions.html", "press-rights.html", "cinematic-studio.html", "authors-journal.html", "words-of-wisdom.html", "readers-club.html", "historical-research.html", "international-press-kit.html"):
    url = ROOT + filename
    assert url in found, f"Missing published page in sitemap: {url}"
    parser = HeadLinks()
    parser.feed(Path(filename).read_text(encoding="utf-8"))
    canonicals = [link.get("href") for link in parser.links if link.get("rel") == "canonical"]
    assert canonicals == [url], f"{filename}: canonical mismatch"

# Newly localized book pages must remain reachable from the home page and catalog.
for locale, filename in (("nl", "dominus-deel1-nl.html"), ("pl", "dominus-tom1-pl.html"), ("pt-BR", "dominus-volume1-pt-br.html")):
    url = ROOT + filename
    assert url in found, f"Missing localized sitemap entry: {url}"
    html = Path(filename).read_text(encoding="utf-8")
    assert f'<html lang="{locale}">' in html, f"Incorrect page language: {filename}"
    parser = HeadLinks()
    parser.feed(html)
    assert [a.get("href") for a in parser.links if a.get("rel") == "canonical"] == [url]
    for entry in ("index.html", "editions.html"):
        assert f'href="{filename}"' in Path(entry).read_text(encoding="utf-8"), f"{entry} does not link to {filename}"

print("PASS: nine-language book canonicals and reciprocal hreflang, author, editorial and compliance sitemap entries.")

