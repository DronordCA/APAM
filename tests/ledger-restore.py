"""Exercise a synthetic ledger with concurrent writers and a SQLite backup."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
import sqlite3
with TemporaryDirectory() as temp:
 path=Path(temp)/'test.db'
 src=sqlite3.connect(path)
 src.executescript(Path('db/001.sql').read_text())
 src.executescript("""
 INSERT INTO members(uid,email,name) VALUES('fixture','fixture@example.invalid','Test');
 INSERT INTO fuel(id,kind,delta_ml,actor,note) VALUES('init','adjustment',2000000,'fixture','Test');
 """)
 def record(i):
  c=sqlite3.connect(path,timeout=15)
  c.execute('PRAGMA foreign_keys=ON')
  try:
   with c:
    c.execute("INSERT INTO fuel(id,kind,delta_ml,actor,reg) VALUES(?,'flight',-1001,'fixture','F-GHKE')",(str(i),))
  except sqlite3.IntegrityError as e:
   assert 'UNIQUE constraint failed: fuel.id' in str(e)
  finally:c.close()
 with ThreadPoolExecutor(max_workers=8) as pool:
  list(pool.map(record,list(range(60))*2))
 backup=sqlite3.connect(Path(temp)/'copy.db')
 src.backup(backup);src.close();backup.close()
 restored=sqlite3.connect(Path(temp)/'copy.db')
 assert restored.execute('PRAGMA integrity_check').fetchone()==('ok',)
 assert not restored.execute('PRAGMA foreign_key_check').fetchall()
 assert restored.execute('SELECT count(*),sum(delta_ml) FROM fuel').fetchone()==(61,1939940)
 assert restored.execute('SELECT stock_ml FROM tank').fetchone()==(1939940,)
 restored.close()
 print('OK 120 écritures, 60 pleins distincts et stock restauré à 1 939,940 L')
