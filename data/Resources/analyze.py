import openpyxl, os, glob, datetime
from collections import Counter, defaultdict

RES = r"C:\Projects\padea\data\Resources"

def load(fn):
    return openpyxl.load_workbook(os.path.join(RES, fn), data_only=True, read_only=True)

print("=" * 70)
print("SESSIONS (full)")
print("=" * 70)
wb = load("sessions.xlsx")
ws = wb["sessions"]
rows = [r for r in ws.iter_rows(values_only=True)]
hdr = rows[0]
sessions = []
for r in rows[1:]:
    if r[0] is None:
        continue
    d = dict(zip(hdr, r))
    sessions.append(d)
for s in sessions:
    dt = s['date']
    wd = dt.strftime('%A') if isinstance(dt, datetime.datetime) else '?'
    flag = '' if wd == s['day'] else f'  <-- DAY MISMATCH (date is {wd})'
    print(f"{s['school'][:28]:28} | {dt.date()} {s['day']:9} | {s['caterer'][:20]:20} | mgr={s['manager']:7} | yr={s['year-levels']}{flag}")
wb.close()
print(f"\nTotal sessions: {len(sessions)}")

print("\n" + "=" * 70)
print("STUDENT ROSTERS (per sheet)")
print("=" * 70)
wb = load("students.xlsx")
total = 0
diet_counter = Counter()
optout = []
roster = defaultdict(list)  # sheet -> list of (name, year, dietary)
for ws in wb.worksheets:
    rows = [r for r in ws.iter_rows(values_only=True)]
    title = rows[0][0]
    # find header row
    hidx = None
    for i, r in enumerate(rows):
        if r and r[0] == 'Student':
            hidx = i; break
    students = []
    for r in rows[hidx+1:]:
        if r and r[0]:
            students.append(r)
    total += len(students)
    yr = Counter(s[1] for s in students)
    print(f"\n[{ws.title}]  title={title!r}  -> {len(students)} students  years={dict(yr)}")
    for s in students:
        name, year, subj, diet = s[0], s[1], s[2], s[3]
        roster[ws.title].append((name, year, diet))
        if diet:
            for part in str(diet).split(','):
                diet_counter[part.strip()] += 1
            if 'opt' in str(diet).lower():
                optout.append((ws.title, name, diet))
wb.close()
print(f"\nTOTAL STUDENTS (all sheets): {total}")
print("\nDIETARY TAG FREQUENCY:")
for k, v in diet_counter.most_common():
    print(f"   {v:3}  {k}")
print("\nOPT-OUT / unusual:")
for o in optout:
    print("   ", o)

print("\n" + "=" * 70)
print("CATERERS + MENUS pricing summary")
print("=" * 70)
wb = load("caterers.xlsx")
ws = wb["caterers"]
for r in ws.iter_rows(values_only=True):
    if r[0]:
        print("  ", r)
wb.close()
