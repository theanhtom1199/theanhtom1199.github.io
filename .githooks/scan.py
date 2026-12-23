#!/usr/bin/env python3
"""Scan files that will be published for forbidden strings.

The list lives OUTSIDE the repo (it contains confidential values):
  $FORBIDDEN_LIST, default ~/Career/Projects/.private/forbidden.txt
Lines: one literal per line, case-insensitive; "warn:" prefix = warning only; "#" = comment.
Usage: python3 .githooks/scan.py [files...]   (default: all git-tracked + untracked, non-ignored files)
Exit 1 if a blocking string is found or the list is missing (fail safe).
"""
import os, subprocess, sys
from pathlib import Path

lst = Path(os.environ.get("FORBIDDEN_LIST", Path.home() / "Career/Projects/.private/forbidden.txt"))
if not lst.exists():
    sys.exit(f"scan: forbidden list not found at {lst}; refusing to continue.")
block, warn = [], []
for line in lst.read_text(encoding="utf-8").splitlines():
    line = line.strip()
    if not line or line.startswith("#"):
        continue
    (warn if line.startswith("warn:") else block).append(line.removeprefix("warn:").strip())

files = sys.argv[1:] or subprocess.run(
    ["git", "ls-files", "--cached", "--others", "--exclude-standard"],
    capture_output=True, text=True, check=True).stdout.split()
TEXT = {".html", ".js", ".css", ".md", ".txt", ".json", ".svg", ".xml", ".csv", ".py", ""}
bad = 0
for f in files:
    p = Path(f)
    if not p.is_file() or p.suffix.lower() not in TEXT or ".githooks" in p.parts:
        continue
    for n, text in enumerate(p.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
        low = text.lower()
        for s in block:
            if s.lower() in low:
                print(f"BLOCK  {f}:{n}: '{s}'"); bad += 1
        for s in warn:
            if s.lower() in low:
                print(f"warn   {f}:{n}: '{s}' (pending approval)")
print(f"scan: {bad} blocking hit(s) in {len(files)} file(s).")
sys.exit(1 if bad else 0)
