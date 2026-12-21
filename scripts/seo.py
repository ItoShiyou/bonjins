"""SEO・AIO 用の <head>（構造化データ・タイトル・説明文）と sitemap.xml / robots.txt / llms.txt を書き出す。
使い方: python3 scripts/seo.py   （BASE を変えれば独自ドメインに一括で切り替わる）"""
import json, re, html, pathlib
BASE = "https://itoshiyou.github.io/bonjins/"
TB = "https://itoshiyou.github.io/thebonjin/"
ROOT = pathlib.Path(__file__).resolve().parent.parent
ORG_ID = BASE + "#org"
# Google Search Console の所有権確認（THE BONJIN と同じアカウントのHTMLタグ）
GSC = "7of9xj6lSGMmLwonhOyUWAXLKN84bB9Jg1A-iTrUSH8"
INSTAGRAM = "https://www.instagram.com/gakuseidantai.bonjins/"

OZONO = {"@type": "Person", "@id": TB + "members/ozono.html#person", "name": "尾薗圭亮", "alternateName": "OZONO KEITO",
  "jobTitle": "THE Bonjin代表・学生団体 Bonjins（凡人ズ）代表", "url": TB + "members/ozono.html", "image": TB + "assets/ozono-hedgehog.jpg",
  "affiliation": {"@type": "CollegeOrUniversity", "name": "宮崎大学 医学部医学科"},
  "memberOf": [{"@id": ORG_ID}, {"@id": TB + "#org"}],
  "sameAs": ["https://x.com/itoushiyou", "https://www.instagram.com/keito_ozono/", "https://github.com/itoshiyou", "https://note.com/kohs2021"]}
ORG = {"@type": "Organization", "@id": ORG_ID, "name": "Bonjins", "alternateName": ["凡人ズ", "ボンジンズ", "学生団体 Bonjins"],
  "url": BASE, "logo": BASE + "assets/icon-512.png", "image": BASE + "assets/og-default.jpg",
  "slogan": "宮崎から世界へ",
  "description": "宮崎の大学を越えて学生が集まるインカレサークルです。アイデアソンやハッカソンで、学生が意見を持ち寄り、考えたことを形にしています。",
  "foundingDate": "2026-12-03", "founder": {"@id": OZONO["@id"]}, "member": [{"@id": OZONO["@id"]}, {"@type": "Person", "name": "梶川"}],
  "address": {"@type": "PostalAddress", "addressRegion": "宮崎県", "addressCountry": "JP"},
  "areaServed": {"@type": "AdministrativeArea", "name": "宮崎県"},
  "knowsAbout": ["アイデアソン", "ハッカソン", "生成AI", "アプリ開発", "学生団体"],
  "contactPoint": {"@type": "ContactPoint", "contactType": "参加・協力の相談", "url": BASE + "#contact", "availableLanguage": "ja"},
  "sameAs": [INSTAGRAM], "parentOrganization": None}
ORG.pop("parentOrganization")
WEBSITE = {"@type": "WebSite", "@id": BASE + "#website", "url": BASE, "name": "Bonjins（凡人ズ）", "inLanguage": "ja", "publisher": {"@id": ORG_ID}}
PAGES = {
 "index.html": dict(path="", crumb=None,
   title="Bonjins（凡人ズ）｜宮崎の学生団体 — アイデアソン・ハッカソンを学生が企画",
   desc="宮崎の大学を越えて学生が集まるインカレサークルです。アイデアソンやハッカソンで、学生が意見を持ち寄り、考えたことを形にしています。",
   graph=[ORG, WEBSITE, OZONO]),
 "about/index.html": dict(path="about/", crumb="団体について",
   title="団体について｜Bonjins（凡人ズ）宮崎の学生団体",
   desc="宮崎の学生団体Bonjins（凡人ズ）について。大事にしていること、できるまでの流れ、学生開発集団THE BONJINとの関係、メンバー、団体概要。",
   graph=[ORG, OZONO], type="AboutPage"),
 "ideathon/index.html": dict(path="ideathon/", crumb="宮崎AIアイデアソン",
   title="第1回 宮崎AIアイデアソン｜2026年12月20日の活動記録 — Bonjins",
   desc="Bonjinsが2026年12月20日に宮崎大学木花キャンパスで開催した第1回 宮崎AIアイデアソン。学生の県内就職を入口に、大学を越えた交流について話し合いました。",
   graph=[ORG]),
 "records/index.html": dict(path="records/", crumb="活動記録",
   title="活動記録｜Bonjins（凡人ズ）— 宮崎学生AIハッカソン第0回からアイデアソンまで",
   desc="宮崎の学生インカレ Bonjinsの活動記録。第1回 宮崎AIアイデアソン（2026年12月20日）と宮崎学生AIハッカソン第0回を振り返ります。",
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
                  "inLanguage": "ja", "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": ORG_ID},
                  "primaryImageOfPage": BASE + "assets/og-default.jpg"})
    if d["crumb"]:
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Bonjins", "item": BASE},
            {"@type": "ListItem", "position": 2, "name": d["crumb"], "item": url}]})
    q = faq(s)
    if q: graph.append({"@type": "FAQPage", "@id": url + "#faq", "mainEntity": q})
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    s = setmeta(s, r"<title>.*?</title>", "<title>" + e(d["title"], False) + "</title>")
    s = setmeta(s, r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + e(d["desc"]) + '">')
    for attr in ('property="og:description"', 'name="twitter:description"'):
        s = re.sub(r'<meta ' + attr + r' content="[^"]*">', lambda _: '<meta ' + attr + ' content="' + e(d["desc"]) + '">', s, count=1)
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

pri = {"": "1.0", "ideathon/": "0.9", "about/": "0.8", "records/": "0.6"}
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
    f"  <url><loc>{BASE + d['path']}</loc><priority>{pri[d['path']]}</priority></url>\n" for d in PAGES.values()) + "</urlset>\n", encoding="utf-8")
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8")
(ROOT / "llms.txt").write_text(f"""# Bonjins（凡人ズ／ボンジンズ）

> 宮崎の学生団体。大学生が自分たちでアイデアソンやハッカソンを企画し、集まって考え、生成AIを使って試作している。合言葉は「宮崎から世界へ」。大学・学年を問わず参加できる。

- 設立：2026年12月3日
- 活動地域：宮崎県
- 代表：尾薗圭亮（宮崎大学医学部医学科）／運営：梶川
- 連絡：Instagram {INSTAGRAM} のDM、またはサイトの連絡先（{BASE}#contact）
- 関係する団体：[THE BONJIN]({TB})（宮崎の学生開発集団。アプリ・ゲーム・ホームページを制作。Bonjinsのイベントの告知に協力）

## 活動と今後の方針

- [第1回 宮崎AIアイデアソン]({BASE}records/#ideathon)：2026年12月20日、宮崎大学 木花キャンパス。お題は「学生が宮崎で働くことを選択肢に入れるには？」。大学を越えた交流に話が広がり、インカレとして活動を続ける方針を決めた。
- 県内大学生の交流を軸に、宮崎県・宮崎市への提案や事業化を目指す。次回の日程は未発表。

## ページ

- [ホーム]({BASE})：団体の紹介、活動、メンバー
- [団体について]({BASE}about/)：大事にしていること、できるまでの流れ、THE BONJINとの関係、メンバー、団体概要
- [宮崎AIアイデアソン]({BASE}ideathon/)：第1回のお題、考え方、試作の案内
- [活動記録]({BASE}records/)：宮崎学生AIハッカソン第0回（2026年11月、参加4人・2チーム）および第1回宮崎AIアイデアソンの記録

## メンバー

- [尾薗圭亮]({TB}members/ozono.html)：代表。THE BONJIN 代表も務める。
- 梶川：運営。
""", encoding="utf-8")
