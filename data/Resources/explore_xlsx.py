import openpyxl, os, glob

RES = r"C:\Projects\padea\data\Resources"
for path in sorted(glob.glob(os.path.join(RES, "*.xlsx"))):
    print("\n" + "=" * 80)
    print("FILE:", os.path.basename(path))
    print("=" * 80)
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
    for ws in wb.worksheets:
        rows = list(ws.iter_rows(values_only=True))
        # trim fully-empty trailing rows
        while rows and all(c is None for c in rows[-1]):
            rows.pop()
        print(f"\n--- SHEET: {ws.title}  ({len(rows)} rows incl header) ---")
        if not rows:
            print("  (empty)")
            continue
        header = rows[0]
        print("COLUMNS:", [c for c in header])
        n = min(len(rows) - 1, 8)
        print(f"FIRST {n} DATA ROWS:")
        for r in rows[1:1 + n]:
            print("   ", list(r))
        if len(rows) - 1 > n:
            print(f"   ... ({len(rows)-1-n} more data rows)")
    wb.close()
