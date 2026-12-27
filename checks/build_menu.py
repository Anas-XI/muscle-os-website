"""The one source for the website's menu, footer and "you are here" trail.

The site has no build step: the pages are served as they are. So this script writes the
shared parts into each page between the <!-- site:... --> markers, and the pages stay plain
HTML that works without JavaScript and that search engines can read.

Change a link or a page name here, then run:  python checks/build_menu.py
It also rewrites docs/site-map.md. checks/check_site.py fails if a page no longer matches.
"""
import html
import os
import re
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'website')
BASE = '/muscle-os-website/'
APPLY = ('https://wa.me/201040796017?text=Hi%20Coach%20Anas%2C%20I%20want%20to%20apply%20for'
         '%201-on-1%20coaching.')

# The four places in the menu.
SECTIONS = [
    ('Coaching', 'index.html', '#coaching'),
    ('App', 'app.html', ''),
    ('Books', 'books/index.html', ''),
    ('Free tools', 'tools/index.html', ''),
]

# Pages with the full menu: page -> (the page above it, its name in the trail).
# A page with no page above it is a main place and gets no trail.
MENU_PAGES = {
    'index.html': (None, 'Home'),
    'app.html': (None, 'App'),
    'books/index.html': (None, 'Books'),
    'tools/index.html': (None, 'Free tools'),
    'portal.html': (None, 'Log in'),
    '404.html': (None, 'Page not found'),

    'intake-form.html': ('index.html', 'Coaching form'),

    'ai-architecture.html': ('app.html', 'How the AI works'),
    'ai-policy.html': ('app.html', 'AI policy'),
    'security.html': ('app.html', 'Security and your data'),

    'books/foundation.html': ('books/index.html', 'Your two books'),
    'products/foundation-bundle.html': ('books/index.html', 'Foundation bundle'),
    'products/nutrition-book.html': ('books/index.html', 'Diet and nutrition book'),
    'products/training-book.html': ('books/index.html', 'Training book'),
    'samples/index.html': ('books/index.html', 'Free chapters'),
    'books/muscle_os_sample.html': ('samples/index.html', 'Four free chapters'),
    'books/sample_diet.html': ('samples/index.html', 'Diet and nutrition'),
    'books/sample_training.html': ('samples/index.html', 'Training and programming'),
    'books/sample_strength.html': ('samples/index.html', 'Strength'),
    'books/sample_recovery.html': ('samples/index.html', 'Recovery and fatigue'),
    'books/sample_sleep.html': ('samples/index.html', 'Sleep'),
    'books/sample_hormones.html': ('samples/index.html', 'Hormones'),

    # Names are the app's names for the same tools.
    'tools/tdee_macro_calculator.html': ('tools/index.html', 'My daily calories'),
    'tools/volume_set_calculator.html': ('tools/index.html', 'Sets per muscle'),
    'tools/rpe_load_calculator.html': ('tools/index.html', 'Weight on the bar'),
    'tools/split_selector_quiz.html': ('tools/index.html', 'How to split my week'),
    'tools/pillar_intake.html': ('tools/index.html', 'What is holding me back?'),
    'tools/analytics.html': ('tools/index.html', 'My training summary'),
    'tools/muscle_os_app.html': ('tools/index.html', 'Training and food app'),
    'tools/training_tool.html': ('tools/index.html', 'Training tool'),
    'tools/tdee_adaptive_engine.html': ('tools/index.html', 'Calorie tool'),
    'products/training-app.html': ('tools/index.html', 'Training tool, paid'),
    'products/tdee-engine.html': ('tools/index.html', 'Calorie tool, paid'),
    'products/omni-hub.html': ('tools/index.html', 'Both tools, paid'),
    'knowledge-hub/index.html': ('tools/index.html', 'Guides and books'),
    'quiz/index.html': ('tools/index.html', 'Which book first?'),
    'guides/index.html': ('tools/index.html', 'Guides'),
    'guides/train_maxing_quick_start.html': ('guides/index.html', 'Training quick start'),
    'guides/diet_maxing_quick_start.html': ('guides/index.html', 'Diet quick start'),
    'guides/plateau_decision_tree.html': ('guides/index.html', 'Why am I stuck?'),
    'guides/deload_decision_tree.html': ('guides/index.html', 'Do I need an easier week?'),
    'guides/recomp_protocol_cheat_sheet.html': ('guides/index.html', 'Lose fat, build muscle'),
    'guides/consistency_workbook.html': ('guides/index.html', 'Build the habit'),

    'privacy.html': ('index.html', 'Privacy'),
    'terms.html': ('index.html', 'Terms'),
    'refund.html': ('index.html', 'Refunds'),
    'dmca.html': ('index.html', 'DMCA and copyright'),
    'unsubscribe.html': ('index.html', 'Unsubscribe'),
}

# Pages with a small header only: page -> where its way back goes. Hand-written in the page.
BOOKS_BACK = 'books/index.html'
SMALL_PAGES = {
    'order.html': 'index.html',
    'order-success.html': 'index.html',
    'pdf/viewer.html': BOOKS_BACK,
    'books/muscle_os_training_book.html': BOOKS_BACK,
    'books/muscle_os_nutrition_book.html': BOOKS_BACK,
    'books/muscle_os_strength.html': BOOKS_BACK,
    'books/muscle_os_recovery.html': BOOKS_BACK,
    'books/muscle_os_sleep.html': BOOKS_BACK,
    'books/muscle_os_hormonal_book.html': BOOKS_BACK,
    'books/muscle_os_master_book.html': BOOKS_BACK,
    'products/nutrition-bundle.html': 'products/foundation-bundle.html',
    'products/training-bundle.html': 'products/foundation-bundle.html',
}

# Old copies that came with a bundle. They keep their addresses and go back to the bundle.
BUNDLE_FOLDERS = ('nutrition bundle/', 'training bundle/')
BUNDLE_BACK = 'products/foundation-bundle.html'

# Not for visitors: never linked from public pages.
PRIVATE = ('admin/', 'flyer.html')

# Public pages that are reached by an address people already have, not by a link on the site.
UNLINKED_ON_PURPOSE = {
    'index.html': 'the front door',
    '404.html': 'shown by the host for a wrong address',
    'products/nutrition-bundle.html': 'old address, now points to the Foundation bundle',
    'products/training-bundle.html': 'old address, now points to the Foundation bundle',
}


def pages():
    found = []
    for folder, _, files in os.walk(SITE):
        for name in files:
            if name.endswith('.html'):
                found.append(os.path.relpath(os.path.join(folder, name), SITE).replace(os.sep, '/'))
    return sorted(found)


def is_private(page):
    return page.startswith(PRIVATE)


def is_bundle(page):
    return page.startswith(BUNDLE_FOLDERS)


def rel(page, target):
    return '../' * page.count('/') + target


def chain(page):
    """The page and the pages above it, top first."""
    out = []
    while page:
        out.insert(0, page)
        page = MENU_PAGES[page][0]
    return out


def current(page, target):
    if page == target:
        return ' aria-current="page"'
    if page != '404.html' and target != 'index.html' and target in chain(page):
        return ' aria-current="true"'
    return ''


def section_links(page, indent):
    out = []
    for label, target, anchor in SECTIONS:
        mark = current(page, target)
        # The coaching form belongs to Coaching, which lives on the home page.
        if target == 'index.html' and page == 'intake-form.html':
            mark = ' aria-current="true"'
        out.append(f'{indent}<a href="{rel(page, target)}{anchor}"{mark}>{label}</a>')
    return '\n'.join(out)


def header(page):
    r = lambda target: rel(page, target)
    apply = f'href="{APPLY}" target="_blank" rel="noopener noreferrer">Apply for coaching</a>'
    out = f'''<header class="site-head">
  <div class="wrap">
    <a class="brand" href="{r('index.html')}">Anas Mo'men</a>
    <nav class="site-nav" aria-label="Main">
{section_links(page, '      ')}
    </nav>
    <a class="login" href="{r('portal.html')}"{current(page, 'portal.html')}>Log in</a>
    <a class="btn btn-line btn-sm" {apply}
  </div>
</header>
<nav class="phone-bar" aria-label="Sections">
{section_links(page, '  ')}
  <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="siteMenu" hidden>Menu</button>
</nav>
<div class="site-menu" id="siteMenu">
  <nav class="sheet" aria-label="Menu">
{section_links(page, '    ')}
    <a href="{r('guides/index.html')}"{current(page, 'guides/index.html')}>Free guides</a>
    <a href="{r('portal.html')}"{current(page, 'portal.html')}>Log in</a>
    <a class="btn btn-primary btn-lg" {apply}
  </nav>
</div>'''
    if page != '404.html' and MENU_PAGES[page][0]:
        steps = chain(page)
        items = []
        for step in steps[:-1]:
            label, anchor = MENU_PAGES[step][1], ''
            if step == 'index.html' and page == 'intake-form.html':
                label, anchor = 'Coaching', '#coaching'
            items.append(f'<li><a href="{r(step)}{anchor}">{html.escape(label)}</a></li>')
        items.append(f'<li aria-current="page">{html.escape(MENU_PAGES[page][1])}</li>')
        out += ('\n<nav class="trail wrap" aria-label="You are here">\n  <ol>\n    '
                + '\n    '.join(items) + '\n  </ol>\n</nav>')
    return out


def footer(page):
    r = lambda target: rel(page, target)
    return f'''<footer class="site-foot">
  <div class="wrap">
    <div class="cols">
      <div class="stack">
        <a class="brand" href="{r('index.html')}">Anas Mo'men</a>
        <p>Strength and muscle coaching, the Muscle OS app and books.</p>
        <p><a href="https://wa.me/201040796017" target="_blank" rel="noopener noreferrer">WhatsApp</a> &nbsp; <a href="https://instagram.com/anas_moamen1" target="_blank" rel="noopener noreferrer">Instagram</a></p>
      </div>
      <div><h3>Train</h3><ul>
        <li><a href="{r('index.html')}#coaching">Coaching</a></li><li><a href="{r('app.html')}">Muscle OS app</a></li><li><a href="{r('books/index.html')}">Books</a></li><li><a href="{r('order.html')}">Order</a></li></ul></div>
      <div><h3>Free</h3><ul>
        <li><a href="{r('tools/index.html')}">Calculators</a></li><li><a href="{r('guides/index.html')}">Guides</a></li><li><a href="{r('books/muscle_os_sample.html')}">Book sample</a></li><li><a href="{r('knowledge-hub/index.html')}">Knowledge hub</a></li></ul></div>
      <div><h3>Your account</h3><ul>
        <li><a href="{r('portal.html')}">Log in</a></li><li><a href="{r('privacy.html')}">Privacy</a></li><li><a href="{r('terms.html')}">Terms</a></li><li><a href="{r('refund.html')}">Refunds</a></li></ul></div>
    </div>
    <div class="legal">
      <p>For education, not medical advice. Talk to a doctor before you change your training or diet if you have a health condition.</p>
      <button type="button" onclick="openMosCookiePreferences()">Cookie options</button>
      <span>&copy; 2026 Anas Mo'men</span>
    </div>
  </div>
</footer>'''


def bundle_header(page):
    return (f'<nav class="mos-nav" aria-label="Way back"><div class="mos-nav-inner">'
            f'<a href="{rel(page, "index.html")}" class="mos-brand">Anas Mo\'men</a>'
            f'<a class="mos-back" href="{rel(page, BUNDLE_BACK)}">Back to the Foundation bundle</a></div></nav>')


def put(text, name, body, first_time, page):
    """Writes body between the markers; the first time, it takes the place of the old copy."""
    block = f'<!-- site:{name} (written by checks/build_menu.py) -->\n{body}\n<!-- /site:{name} -->'
    marked = rf'<!-- site:{name} .*?<!-- /site:{name} -->'
    for pattern in (marked, first_time):
        text, done = re.subn(pattern, lambda _: block, text, count=1, flags=re.S)
        if done:
            return text
    raise SystemExit(f'{page}: no place for the {name}')


def render(page, text):
    """The page as it should be. Pages with a hand-written small header are left alone."""
    if page in MENU_PAGES:
        text = put(text, 'header', header(page),
                   r'(<!-- SITE HEADER[^\n]*-->\n)?<header class="site-head">.*?</header>', page)
        text = put(text, 'footer', footer(page),
                   r'(<!-- SITE FOOTER[^\n]*-->\n)?<footer class="site-foot">.*?</footer>', page)
    elif is_bundle(page):
        if '<!-- site:header ' not in text and '<nav class="mos-nav">' not in text:
            text = re.sub(r'<body[^>]*>', lambda m: m[0] + '\n<nav class="mos-nav"></nav>\n', text, count=1)
        text = put(text, 'header', bundle_header(page), r'<nav class="mos-nav">.*?</nav>', page)
    return text


class Links(HTMLParser):
    """Addresses a page points at, its ids, and the page names its scripts use."""

    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.links, self.files, self.ids, self.scripted, self._script = [], [], set(), [], False
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self._script = tag == 'script'
        if a.get('id'):
            self.ids.add(a['id'])
        if tag == 'a' and a.get('name'):
            self.ids.add(a['name'])
        if tag in ('a', 'area') and a.get('href') is not None:
            self.links.append(a['href'])
        if tag == 'meta' and (a.get('http-equiv') or '').lower() == 'refresh':
            self.links.append((a.get('content') or '').split('url=')[-1])
        if tag in ('img', 'script', 'source') and a.get('src'):
            self.files.append(a['src'])
        if tag == 'link' and a.get('rel') != 'canonical' and a.get('href'):
            self.files.append(a['href'])

    def handle_endtag(self, tag):
        if tag == 'script':
            self._script = False

    def handle_data(self, data):
        if self._script:
            self.scripted += re.findall(r'''["'`]([\w./ -]+\.html)(?:[?#][^"'`]*)?["'`]''', data)


def resolve(page, link):
    """(file, anchor) for a link inside the site, or None for one that leaves it."""
    parts = urlsplit(link.strip())
    if parts.scheme or parts.netloc:
        return None
    path = unquote(parts.path)
    if not path:
        return (page, parts.fragment)
    if path.startswith(BASE):
        path = path[len(BASE):] or 'index.html'
    elif path.startswith('/'):
        return (path, parts.fragment)
    else:
        base = '' if page == '404.html' else os.path.dirname(page)
        path = os.path.join(base, path)
    path = os.path.normpath(path).replace(os.sep, '/')
    if os.path.isdir(os.path.join(SITE, path)):
        path = os.path.normpath(os.path.join(path, 'index.html')).replace(os.sep, '/')
    return (path, parts.fragment)


def read(page):
    with open(os.path.join(SITE, page), encoding='utf-8', newline='') as f:
        return f.read()


def linked_from(parsed):
    """page -> the public pages that lead to it (by a link, or by a script)."""
    into = {page: set() for page in parsed}
    for page, found in parsed.items():
        if is_private(page):
            continue
        for link in found.links + found.scripted:
            to = resolve(page, link)
            if to and to[0] in into and to[0] != page:
                into[to[0]].add(page)
    return into


def site_map(parsed):
    into = linked_from(parsed)
    names = {p: MENU_PAGES[p][1] for p in MENU_PAGES}
    out = ['# Website map', '',
           'Written by `checks/build_menu.py`. Do not edit by hand.', '',
           'The published folder is `website/` (see `.github/workflows/deploy-website.yml`). This file is not published.',
           '', '"Back" is the trail under the menu, or the link in a small header.', '',
           '| Page | Home | How people reach it | Where back goes |', '|---|---|---|---|']
    for page in pages():
        above = MENU_PAGES.get(page, (None, None))[0]
        if is_private(page):
            home, back = 'Not for visitors', 'nowhere (not linked)'
        elif page in MENU_PAGES:
            home = MENU_PAGES[chain(page)[0]][1]
            if page == 'intake-form.html':
                home = 'Coaching'
            elif above == 'index.html':
                home = 'Footer'
            elif page == 'index.html':
                home = 'Coaching'
            back = ' > '.join(names[p] for p in chain(page)[:-1]) if above else 'the menu'
            if page == 'intake-form.html':
                back = 'Coaching'
        elif page in SMALL_PAGES:
            home = 'Account' if page.startswith('order') else 'Books'
            back = SMALL_PAGES[page]
        else:
            home, back = 'Books (old bundle copy)', BUNDLE_BACK
        sources = sorted(into[page])
        if page in UNLINKED_ON_PURPOSE and not sources:
            reach = UNLINKED_ON_PURPOSE[page]
        elif is_bundle(page):
            reach = 'saved links' + (', ' + ', '.join(sources) if sources else '')
        elif len(sources) > 10:
            reach = 'the menu or footer on every page'
        elif sources:
            reach = ', '.join(sources)
        else:
            reach = 'not linked'
        out.append(f'| `{page}` | {home} | {reach} | {back} |')
    return '\n'.join(out) + '\n'


def write(path, text):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


if __name__ == '__main__':
    changed = 0
    for page in pages():
        old = read(page)
        new = render(page, old)
        if new != old:
            write(os.path.join(SITE, page), new)
            changed += 1
    parsed = {page: Links(read(page)) for page in pages()}
    write(os.path.join(ROOT, 'docs', 'site-map.md'), site_map(parsed))
    print(f'{changed} page(s) changed. docs/site-map.md written.')
