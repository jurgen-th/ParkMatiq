#!/usr/bin/env python3
"""E025 (edition 2): reparse partner DOCX/PPTX, cross-check IDs/counts against registers, record hashes of
the files the previews were rendered from. Run from docs/audits/AUD-001 after rendering.
Exit 0 = all checks pass, 1 = a check failed."""
import csv, re, zipfile, hashlib, sys, subprocess
from docx import Document
from pptx import Presentation
ok = True
def chk(name, cond, detail=""):
    global ok; ok &= bool(cond); print(("PASS " if cond else "FAIL ") + name + (f" — {detail}" if detail else ""))
F = list(csv.DictReader(open('reports/FINDINGS.csv'))); COV = list(csv.DictReader(open('COVERAGE.csv'))); ids = {f['id'].replace('AUD-001-', '') for f in F}
D = 'reports/ParkMatiq-AUD-001-Partner-Report.docx'; P = 'reports/ParkMatiq-AUD-001-Partner-Briefing.pptx'
for f in (D, P): print('sha256', f, hashlib.sha256(open(f, 'rb').read()).hexdigest())
d = Document(D); z = zipfile.ZipFile(D); x = z.read('word/document.xml').decode()
styles = {p.style.name for p in d.paragraphs}
chk('DOCX heading styles', {'Title', 'Heading 1', 'Heading 2'} <= styles, str(sorted(s for s in styles if 'Head' in s or s == 'Title')))
pics = re.findall(r'<wp:docPr [^>]*>', x); chk('DOCX images all have alt text', pics and all('descr="' in p for p in pics), f"{len(pics)} images")
chk('DOCX footer PAGE field', any('PAGE' in z.read(n).decode() for n in z.namelist() if 'footer' in n))
txt = '\n'.join(p.text for p in d.paragraphs) + '\n'.join(c.text for t in d.tables for r in t.rows for c in r.cells)
found = set(re.findall(r'\bF0\d\d\b', txt)); chk('DOCX references every finding ID, no unknown', found == ids, f"missing {sorted(ids-found)} unknown {sorted(found-ids)}")
chk('DOCX counts', f"It found {len(F)} issues" in txt and f"split into {len(COV)} specific checks" in txt)
chk('DOCX is edition 2 (no stale baseline)', 'c49bdea' not in txt and '0c905ef' in txt)
chk('DOCX covers the presentation version (F002/F006 section)', 'The presentation version and developer tools' in txt and '18 invented' in txt)
pdf = 'reports/previews/docx/ParkMatiq-AUD-001-Partner-Report.pdf'; pages = int(re.search(r'Pages:\s+(\d+)', subprocess.check_output(['pdfinfo', pdf], text=True)).group(1))
pngs = len([n for n in __import__('os').listdir('reports/previews/docx') if n.startswith('page-')]); chk('DOCX preview pages = PNG count', pages == pngs, f"{pages} pages")
p = Presentation(P); allt = ''; notes = 0
for s in p.slides:
    for sh in s.shapes:
        if sh.has_text_frame: allt += sh.text_frame.text + '\n'
        if sh.shape_type == 13: chk(f'PPTX picture alt text slide {p.slides.index(s)+1}', sh._element.xpath('./p:nvPicPr/p:cNvPr/@descr'))
    n = s.notes_slide.notes_text_frame.text; allt += n; notes += bool(n.strip())
chk('PPTX 16:9 and 10-14 slides', abs(p.slide_width / p.slide_height - 16 / 9) < 0.01 and 10 <= len(p.slides) <= 14, f"{len(p.slides)} slides")
chk('PPTX notes on every slide', notes == len(p.slides))
charts = [sh.chart for s in p.slides for sh in s.shapes if sh.has_chart]; chk('PPTX native charts', len(charts) == 2)
sevvals = list(charts[0].plots[0].series[0].values); exp = [sum(f['severity'] == s for f in F) for s in ('High', 'Medium', 'Low', 'Informational')]
chk('PPTX severity chart = FINDINGS.csv', [int(v) for v in sevvals] == exp, f"{sevvals} vs {exp}")
covtot = sum(sum(int(v) for v in ser.values) for ser in charts[1].plots[0].series); chk('PPTX coverage chart totals = COVERAGE.csv', covtot == len(COV), f"{covtot}")
found = set(re.findall(r'\bF0\d\d\b', allt)); chk('PPTX references every finding ID, no unknown', found == ids, f"missing {sorted(ids-found)}")
chk('PPTX is edition 2 and covers the demo finding', 'c49bdea' not in allt and '0c905ef' in allt and '/demo/' in allt and '465' in allt)
ppdf = 'reports/previews/pptx/ParkMatiq-AUD-001-Partner-Briefing.pdf'; sp = int(re.search(r'Pages:\s+(\d+)', subprocess.check_output(['pdfinfo', ppdf], text=True)).group(1)); chk('PPTX preview pages = slides', sp == len(p.slides))
sys.exit(0 if ok else 1)
