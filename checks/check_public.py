"""Stops publishing if something private is in this public repository.

It looks for: paid books (as PDF or as text), client records, server code and
file types the website does not use. Run it with: python checks/check_public.py
"""
import hashlib
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
WORDS = 10          # length of a compared phrase
KEEP_ONE_IN = 16    # only this share of phrases is stored and compared
TEXT_LIMIT = 20     # stored phrases allowed in one file (about 300 words of a book)
RECORD_LIMIT = 3    # health fields allowed in one data file

ALLOWED_TYPES = {
    '.html', '.css', '.js', '.json', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.ico',
    '.txt', '.xml', '.woff', '.woff2', '.yml', '.pdf',
}
ALLOWED_OTHER = {
    'README.md', '.gitignore', 'checks/check_public.py', 'checks/build_menu.py', 'checks/check_site.py',
    'docs/site-map.md', 'website/assets/vendor/pdfjs/LICENSE',
}
# Client records are data files, so a new data file is blocked until it is added here.
DATA_FILES = {
    'checks/fingerprints.json', 'website/assets/data/decision_rules.json', 'website/assets/data/exercises-master.json',
    'website/assets/data/food-database.json', 'website/config/app-config.json', 'website/manifest.json',
    'website/tools/manifest.json',
}
PRIVATE_FOLDERS = {'worker', 'mos_bot', 'mos_os', 'users', 'clients', 'checkins', 'programs_json', 'drafts', 'vault_index'}
RECORD_FIELDS = {
    'bodyweight_kg', 'weight_kg', 'height_cm', 'injuries', 'gut_health', 'medical', 'medications', 'last_bloodwork',
    'known_deficiencies', 'family_history', 'mental_health_concern', 'mental_health_care', 'ed_risk',
    'triage_result', 'crisis_incident_id', 'supplement_regimen', 'stress_level', 'sleep_hours', 'mobility_limitations',
}


def phrases(text):
    """Short fingerprints of the text. The text cannot be read back from them."""
    text = re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m[1], 16)), text)
    text = re.sub(r'\\[nrt]', ' ', text)
    words = re.findall(r'\w+', html.unescape(re.sub(r'<[^>]+>', ' ', text)).lower())
    found = set()
    for i in range(len(words) - WORDS + 1):
        digest = hashlib.sha256(' '.join(words[i:i + WORDS]).encode()).hexdigest()
        if int(digest[-4:], 16) % KEEP_ONE_IN == 0:
            found.add(digest[:12])
    return found


def record_fields(text):
    """Health fields that hold a filled-in value, as in a saved client record."""
    names = re.findall(r'"(\w+)"\s*:\s*(?!""|null|\[\s*\]|\{\s*\})["\[\d.tf-]', text)
    return RECORD_FIELDS & set(names)


def problems(root):
    with open(os.path.join(HERE, 'fingerprints.json'), encoding='utf-8') as f:
        known = json.load(f)
    book, samples = set(known['book_phrases']), known['free_pdfs']
    if len(book) < 1000 or not samples:
        return ['checks/fingerprints.json: the list of book fingerprints is damaged']

    found, count = [], 0
    for folder, dirs, files in os.walk(root):
        dirs[:] = [d for d in dirs if d != '.git']
        for name in files + [d for d in dirs if os.path.islink(os.path.join(folder, d))]:
            path = os.path.join(folder, name)
            rel = os.path.relpath(path, root).replace(os.sep, '/')
            count += 1
            if os.path.islink(path):
                found.append(f'{rel}: links to other files are not allowed')
                continue
            if PRIVATE_FOLDERS & set(rel.lower().split('/')[:-1]):
                found.append(f'{rel}: this folder holds private work')
                continue
            kind = os.path.splitext(name)[1].lower()
            if kind not in ALLOWED_TYPES and rel not in ALLOWED_OTHER and name != '.gitignore':
                found.append(f'{rel}: the website does not use this type of file')
                continue
            if kind == '.json' and rel not in DATA_FILES:
                found.append(f'{rel}: new data file. If it holds nothing private, add it to DATA_FILES')
                continue
            with open(path, 'rb') as f:
                data = f.read()
            if kind == '.pdf' or b'%PDF-' in data[:1024]:
                if samples.get(rel) != hashlib.sha256(data).hexdigest():
                    found.append(f'{rel}: this PDF is not one of the free samples')
                continue
            if rel == 'checks/fingerprints.json' or kind in {'.png', '.jpg', '.jpeg', '.webp', '.ico', '.woff', '.woff2'}:
                continue
            text = data.decode('utf-8', 'ignore')
            hits = len(phrases(text) & book)
            if hits > TEXT_LIMIT:
                found.append(f'{rel}: holds text from a paid book (about {hits * KEEP_ONE_IN} words)')
            if len(record_fields(text)) > RECORD_LIMIT:
                found.append(f'{rel}: looks like a client health record')
    if count < 50:
        found.append(f'only {count} files were checked, so the check did not run properly')
    return found


if __name__ == '__main__':
    result = problems(os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(HERE)))
    for line in result:
        print('BLOCKED', line)
    print(f'{len(result)} problem(s). Nothing was published.' if result else 'OK: no private files found.')
    sys.exit(1 if result else 0)
