from datetime import datetime, timezone
from pathlib import Path
from subprocess import check_output
from collections import defaultdict

today = datetime.now(timezone.utc).date()
groups = defaultdict(list)
history = check_output(['git','log','--no-merges','--format=%ct %H %s'],text=True)
for line in history.splitlines():
    timestamp, sha, subject = line.split(' ',2)
    day = datetime.fromtimestamp(int(timestamp),timezone.utc).date()
    if subject.startswith('docs: daily activity') or (today-day).days > 25:
        continue
    groups[day].append(f'- {sha[:8]} {subject}')
for day, entries in groups.items():
    path = Path('evidence/activity') / f'{day}.md'
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(f'# Repository activity • {day} UTC\n\n'+'\n'.join(entries[::-1])+'\n')
