#!/usr/bin/env python3
"""Read RTVE's public sports listings without calling its playback APIs."""
import json
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo
import sys

PAGE = "https://www.rtve.es/play/videos/directo/deportes/"
MADRID = ZoneInfo("Europe/Madrid")

class Schedule(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.row, self.anchor, self.tag, self.events = None, False, None, []
    def handle_starttag(self, name, attrs):
        at = dict(attrs)
        if name == "li" and all(at.get(k) for k in ("data-day", "data-time", "data-setup")):
            try:
                local = datetime.strptime(at["data-day"] + " " + at["data-time"], "%d-%m-%Y %H:%M:%S").replace(tzinfo=MADRID)
                meta = json.loads(at["data-setup"])
                self.row = {"start": local.isoformat(), "id": str(meta.get("idAsset", "")),
                            "live": str(meta.get("isLive", "")).lower() == "true",
                            "account": str(meta.get("requireLogged", "")).lower() == "true"}
            except (ValueError, TypeError, AttributeError):
                self.row = None
        if self.row is None:
            return
        if name == "span" and not self.tag:
            for word in ("pretitle", "maintitle"):
                key = "category" if word == "pretitle" else "title"
                if word in at.get("class", "").split() and key not in self.row:
                    self.tag = key
                    self.row[key] = ""
        if name == "a" and at.get("href") and at.get("title"):
            target = urljoin(PAGE, at["href"])
            u = urlsplit(target)
            if u.scheme == "https" and u.hostname == "www.rtve.es" and u.path.startswith("/play/videos/directo/") and target != PAGE:
                title = " ".join(at["title"].split())
                self.row.setdefault("url", target)
                self.row.setdefault("linktitle", title)
    def handle_data(self, data):
        if self.row is not None and self.tag:
            self.row[self.tag] += data
    def handle_endtag(self, name):
        if name == "span":
            self.tag = None
        if name != "li" or self.row is None:
            return
        row, self.row = self.row, None
        title = " ".join(row.get("title", "").split())
        cat = " ".join(row.get("category", "").split())
        if not title:
            title = row.get("linktitle", "").removeprefix("Seguir emisión en directo: ")
        if not row.get("url") or not title or cat.casefold() == "programa":
            return
        row["title"], row["category"] = title, cat or "Teledeporte"
        row.pop("linktitle", None)
        self.events.append(row)

def main():
    if len(sys.argv) > 1:
        html = Path(sys.argv[1]).read_text(encoding="utf-8")
    else:
        req = Request(PAGE, headers={"User-Agent": "MiTV sports schedule reader/1.0", "Accept": "text/html"})
        with urlopen(req, timeout=30) as resp:
            body = resp.read(1_500_001)
            if len(body) > 1_500_000:
                raise RuntimeError("RTVE page exceeded expected size")
            html = body.decode(resp.headers.get_content_charset() or "utf-8", errors="replace")
    parser = Schedule()
    parser.feed(html)
    events = sorted({(x["start"], x["url"]):x for x in parser.events}.values(), key=lambda x:x["start"])
    now = datetime.now(timezone.utc)
    if not events or not any(abs((datetime.fromisoformat(x["start"])-now).total_seconds()) < 4*86400 for x in events):
        raise SystemExit("No usable recent RTVE listings; keeping prior data")
    output = Path("deportes-rtve.json")
    old = {}
    if output.exists():
        try:
            old = json.loads(output.read_text(encoding="utf-8"))
        except (ValueError, OSError):
            pass
    if old.get("events") == events and old.get("updated") and (now-datetime.fromisoformat(old["updated"])).total_seconds() < 2_700:
        return
    content = {"source": PAGE, "updated": now.isoformat(timespec="seconds"), "events":events}
    output.write_text(json.dumps(content, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(f"{len(events)} listings")

if __name__ == "__main__":
    main()
