"""SEO・AIO 用の <head>（構造化データ・タイトル・説明文）と sitemap.xml / robots.txt / llms.txt を書き出す。
使い方: python3 scripts/seo.py   （BASE を変えれば独自ドメインに一括で切り替わる）"""
import json, re, html, pathlib, datetime
BASE = "https://itoshiyou.github.io/bonjins/"
TB = "https://itoshiyou.github.io/thebonjin/"
ROOT = pathlib.Path(__file__).resolve().parent.parent
ORG_ID = BASE + "#org"
EVENT_ID = BASE + "ideathon/#event"
FORM = "https://docs.google.com/forms/d/e/1FAIpQLSeNERRBNXYRI4dK2om5Pmw7_62T6BDBao_YyXMpZq5mkiLogw/viewform"
# Google Search Console の所有権確認（THE BONJIN と同じアカウントのHTMLタグ）
GSC = "7of9xj6lSGMmLwonhOyUWAXLKN84bB9Jg1A-iTrUSH8"
INSTAGRAM = "https://www.instagram.com/gakuseidantai.bonjins/"

OZONO = {"@type": "Person", "@id": TB + "members/ozono.html#person", "name": "尾薗圭亮", "alternateName": "OZONO KEITO",
  "jobTitle": "THE Bonjin代表・学生団体 Bonjins（凡人ズ）代表", "url": TB + "members/ozono.html", "image": TB + "assets/ozono-hedgehog.jpg",
  "affiliation": {"@type": "CollegeOrUniversity", "name": "宮崎大学 医学部医学科"},
  "memberOf": [{"@id": ORG_ID}, {"@id": TB + "#org"}],
  "alumniOf": {"@type": "CollegeOrUniversity", "name": "電気通信大学"},
  "sameAs": ["https://x.com/itoushiyou", "https://www.instagram.com/keito_ozono/", "https://github.com/itoshiyou", "https://note.com/kohs2021"]}
ORG = {"@type": "Organization", "@id": ORG_ID, "name": "Bonjins", "alternateName": ["凡人ズ", "ボンジンズ", "学生団体 Bonjins"],
  "url": BASE, "logo": BASE + "assets/icon-512.png", "image": BASE + "assets/og-default.jpg",
  "slogan": "凡人が、集まって、やってみる。",
  "description": "宮崎の学生団体。大学生が自分たちでアイデアソンやハッカソンを企画し、集まって考え、生成AIを使って試作している。大学・学年を問わず参加できる。",
  "foundingDate": "2026-12-03", "founder": {"@id": OZONO["@id"]}, "member": [{"@id": OZONO["@id"]}, {"@type": "Person", "name": "梶川"}],
  "address": {"@type": "PostalAddress", "addressRegion": "宮崎県", "addressCountry": "JP"},
  "areaServed": {"@type": "AdministrativeArea", "name": "宮崎県"},
  "knowsAbout": ["アイデアソン", "ハッカソン", "生成AI", "アプリ開発", "学生団体"],
  "contactPoint": {"@type": "ContactPoint", "contactType": "参加・協力の相談", "url": BASE + "#contact", "availableLanguage": "ja"},
  "sameAs": [INSTAGRAM], "parentOrganization": None}
ORG.pop("parentOrganization")
WEBSITE = {"@type": "WebSite", "@id": BASE + "#website", "url": BASE, "name": "Bonjins（凡人ズ）", "inLanguage": "ja", "publisher": {"@id": ORG_ID}}
EVENT = {"@type": "Event", "@id": EVENT_ID, "name": "宮崎AIアイデアソン",
  "description": "大学生が企業から出されたお題にひとりずつ案を考えて発表し、後半は生成AIを使ってアプリを試作するイベント。初心者向け、参加無料。",
  "startDate": "2026-12-20T13:00:00+09:00", "endDate": "2026-12-20T17:00:00+09:00",
  "eventStatus": "https://schema.org/EventScheduled", "eventAttendanceMode": "https://schema.org/MixedEventAttendanceMode",
  "location": [{"@type": "Place", "name": "宮崎大学", "address": {"@type": "PostalAddress", "addressLocality": "宮崎市", "addressRegion": "宮崎県", "addressCountry": "JP"}},
               {"@type": "VirtualLocation", "name": "Google Meet", "url": BASE + "ideathon/"}],
  "image": [BASE + "assets/og-ideathon.jpg"], "isAccessibleForFree": True, "inLanguage": "ja",
  "organizer": {"@id": ORG_ID}, "url": BASE + "ideathon/",
  "audience": {"@type": "EducationalAudience", "educationalRole": "student", "audienceType": "大学生（所属大学は問わない）"},
  "offers": {"@type": "Offer", "price": "0", "priceCurrency": "JPY", "availability": "https://schema.org/InStock",
             "url": FORM, "validThrough": "2026-12-19T23:59:00+09:00"}}

PAGES = {
 "index.html": dict(path="", crumb=None,
   title="Bonjins（凡人ズ）｜宮崎の学生団体 — アイデアソン・ハッカソンを学生が企画",
   desc="宮崎の学生団体Bonjins（凡人ズ）。大学生が自分たちでアイデアソンやハッカソンを企画し、集まって考え、生成AIで試作しています。2026年12月20日（日）に宮崎AIアイデアソンを開催（宮崎大学＋オンライン・参加無料）。",
   graph=[ORG, WEBSITE, OZONO, EVENT]),
 "about/index.html": dict(path="about/", crumb="団体について",
   title="団体について｜Bonjins（凡人ズ）宮崎の学生団体",
   desc="宮崎の学生団体Bonjins（凡人ズ）について。大事にしていること、できるまでの流れ、学生開発集団THE BONJINとの関係、メンバー、団体概要。",
   graph=[ORG, OZONO], type="AboutPage"),
 "ideathon/index.html": dict(path="ideathon/", crumb="宮崎AIアイデアソン",
   title="宮崎AIアイデアソン 2026年12月20日（日）｜大学生・参加無料・宮崎大学＋オンライン — Bonjins",
   desc="2026年12月20日（日）13:00〜17:00、宮崎大学とオンライン（Google Meet）で開催。企業のお題にひとりずつ案を出して発表し、後半は生成AIでアプリを試作します。大学生なら誰でも参加無料、申込は12月19日まで。",
   graph=[EVENT, ORG]),
 "records/index.html": dict(path="records/", crumb="活動記録",
   title="活動記録｜Bonjins（凡人ズ）— 宮崎学生AIハッカソン第0回からアイデアソンまで",
   desc="Bonjins（凡人ズ）のこれまでとこれから。4人で開いた宮崎学生AIハッカソン第0回の記録と、2026年12月20日の宮崎AIアイデアソンまでの予定。",
   graph=[ORG]),
}

def faq(text):
    qs = re.findall(r"<details><summary>(.*?)</summary>(.*?)</details>", text, re.S)
    clean = lambda h: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", h))).strip()
    return [{"@type": "Question", "name": clean(q), "acceptedAnswer": {"@type": "Answer", "text": clean(a)}} for q, a in qs]

def setmeta(s, pat, new):
    s2, n = re.subn(pat, lambda m: new, s, count=1)
    assert n == 1, pat
    return s2

e = html.escape
for f, d in PAGES.items():
    p = ROOT / f; s = p.read_text(encoding="utf-8")
    url = BASE + d["path"]
    graph = list(d["graph"])
    graph.append({"@type": d.get("type", "WebPage"), "@id": url + "#webpage", "url": url, "name": d["title"], "description": d["desc"],
                  "inLanguage": "ja", "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": EVENT_ID if "ideathon" in f else ORG_ID},
                  "primaryImageOfPage": BASE + ("assets/og-ideathon.jpg" if "ideathon" in f else "assets/og-default.jpg")})
    if d["crumb"]:
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Bonjins", "item": BASE},
            {"@type": "ListItem", "position": 2, "name": d["crumb"], "item": url}]})
    q = faq(s)
    if q: graph.append({"@type": "FAQPage", "@id": url + "#faq", "mainEntity": q})
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    s = setmeta(s, r"<title>.*?</title>", "<title>" + e(d["title"], False) + "</title>")
    s = setmeta(s, r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + e(d["desc"]) + '">')
    s = re.sub(r'\n<script type="application/ld\+json">.*?</script>', "", s, flags=re.S)
    s = re.sub(r'\n<link rel="(?:icon|apple-touch-icon|sitemap)"[^>]*>', "", s)
    s = re.sub(r'\n<meta name="google-site-verification"[^>]*>', "", s)
    s = s.replace('<meta name="theme-color"', '<meta name="google-site-verification" content="' + GSC + '">\n<meta name="theme-color"', 1)
    pre = "../" if "/" in f else "./"
    s = s.replace('<meta name="theme-color"',
        f'<link rel="icon" href="{pre}assets/favicon-32.png" sizes="32x32" type="image/png">\n<link rel="apple-touch-icon" href="{pre}assets/apple-touch-icon.png">\n<meta name="theme-color"', 1)
    s = s.replace("</head>", '<script type="application/ld+json">' + ld + "</script>\n</head>", 1)
    p.write_text(s, encoding="utf-8")
    print(f, "faq:", len(q))

today = datetime.date.today().isoformat()
pri = {"": "1.0", "ideathon/": "0.9", "about/": "0.8", "records/": "0.6"}
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
    f"  <url><loc>{BASE + d['path']}</loc><lastmod>{today}</lastmod><priority>{pri[d['path']]}</priority></url>\n" for d in PAGES.values()) + "</urlset>\n", encoding="utf-8")
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8")
(ROOT / "llms.txt").write_text(f"""# Bonjins（凡人ズ／ボンジンズ）

> 宮崎の学生団体。大学生が自分たちでアイデアソンやハッカソンを企画し、集まって考え、生成AIを使って試作している。合言葉は「凡人が、集まって、やってみる。」大学・学年を問わず参加できる。

- 設立：2026年12月3日
- 拠点：宮崎県（宮崎大学）
- 代表：尾薗圭亮（宮崎大学医学部医学科）／運営：梶川
- 連絡：Instagram {INSTAGRAM} のDM、またはサイトの連絡先（{BASE}#contact）
- 関係する団体：[THE BONJIN]({TB})（宮崎の学生開発集団。アプリ・ゲーム・ホームページを制作。Bonjinsのイベントの告知に協力）

## 次のイベント：宮崎AIアイデアソン

- [開催案内・申し込み]({BASE}ideathon/)
- 日時：2026年12月20日（日）13:00〜17:00（受付12:45〜）
- 場所：宮崎大学（教室は調整中）とオンライン（Google Meet）
- 対象：大学生（所属大学は問わない）。AIやプログラミングが初めてでも参加できる
- 参加費：無料
- 申込締切：2026年12月19日（土）（Googleフォーム）
- 内容：企業から出されたお題に、ひとりずつ案を考えて発表（発表3分・質疑2分）。後半は生成AIでアプリを試作
- 全日程に参加した人には、Bonjinsが参加証明書を出す
- 企業・団体からのお題の締切：2026年12月16日（水）。協力は無料

## ページ

- [ホーム]({BASE})：団体の紹介、活動、メンバー
- [団体について]({BASE}about/)：大事にしていること、できるまでの流れ、THE BONJINとの関係、メンバー、団体概要
- [宮崎AIアイデアソン]({BASE}ideathon/)：当日の流れ、考え方、申し込み、企業の方へ、よくある質問
- [活動記録]({BASE}records/)：宮崎学生AIハッカソン第0回（2026年11月、参加4人・2チーム）の記録と、これからの予定

## メンバー

- [尾薗圭亮]({TB}members/ozono.html)：代表。THE BONJIN 代表も務める。
- 梶川：運営。
""", encoding="utf-8")
