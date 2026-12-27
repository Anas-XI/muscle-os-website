"""Stops a broken website: run it with  python checks/check_site.py

It fails on: a link or file that does not exist, a public page without a menu or a way back,
a public page nobody links to, and a menu, footer or site map that no longer matches
checks/build_menu.py.
"""
import os
import sys

import build_menu as site


def problems():
    found = []
    pages = site.pages()
    parsed = {page: site.Links(site.read(page)) for page in pages}

    for page in set(site.MENU_PAGES) | set(site.SMALL_PAGES):
        if page not in parsed:
            found.append(f'{page}: listed in build_menu.py but the file is gone')

    for page, links in parsed.items():
        if site.is_private(page):
            continue
        text = site.read(page)

        for link in links.links + links.files:
            if link.startswith(('data:', 'javascript:')) or '${' in link:
                continue
            to = site.resolve(page, link)
            if not to:
                continue
            target, anchor = to
            if not os.path.isfile(os.path.join(site.SITE, target)):
                found.append(f'{page}: broken link "{link}"')
            elif anchor and target in parsed and anchor not in parsed[target].ids \
                    and not (target == page and f'#{anchor}' not in text):
                if not target.startswith('pdf/'):
                    found.append(f'{page}: "{link}" points at a part that is not on the page')

        if page in site.MENU_PAGES:
            if '<!-- site:header ' not in text:
                found.append(f'{page}: no menu')
                continue
            if 'shell.js' not in text:
                found.append(f'{page}: the phone menu cannot open without assets/js/shell.js')
        elif page in site.SMALL_PAGES or site.is_bundle(page):
            back = site.SMALL_PAGES.get(page, site.BUNDLE_BACK)
            hrefs = [site.resolve(page, x) for x in links.links]
            if back not in [to[0] for to in hrefs if to]:
                found.append(f'{page}: no way back to {back}')
        else:
            found.append(f'{page}: new page. Give it a place in checks/build_menu.py')
            continue

        if site.render(page, text) != text:
            found.append(f'{page}: menu or footer is out of date. Run python checks/build_menu.py')

    for page, sources in site.linked_from(parsed).items():
        if not sources and not site.is_private(page) and not site.is_bundle(page) \
                and page not in site.UNLINKED_ON_PURPOSE:
            found.append(f'{page}: nobody links to this page')

    with open(os.path.join(site.ROOT, 'docs', 'site-map.md'), encoding='utf-8') as f:
        if not found and f.read() != site.site_map(parsed):
            found.append('docs/site-map.md is out of date. Run python checks/build_menu.py')
    return found


if __name__ == '__main__':
    result = problems()
    for line in result:
        print('BROKEN', line)
    print(f'{len(result)} problem(s).' if result else 'OK: menu, links and ways back are fine.')
    sys.exit(1 if result else 0)
