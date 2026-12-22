"""Assemble et vérifie le script D1 réservé à une base de production neuve."""
from pathlib import Path
import sqlite3

root = Path(__file__).resolve().parents[1] / 'db'
schema = (root / '001.sql').read_text()
marker = (root / '004-production-closed.sql').read_text()
# Exclure le rattrapage historique et les commandes propres à la CLI.
def lines(sql):
    return [line for line in sql.splitlines() if line.strip() and not line.lstrip().startswith('--')]

definitions, seeds = [], []
for line in lines(schema):
    if line.startswith(('UPDATE aircraft SET ', 'UPDATE settings SET ', 'PRAGMA foreign_keys=')):
        continue
    if line.startswith('INSERT OR IGNORE'):
        seeds.append(line.replace('INSERT OR IGNORE', 'INSERT'))
    else:
        definitions.append(line.replace('IF NOT EXISTS ', ''))
# Une deuxième exécution sur une base APAM doit s'arrêter dès CREATE TABLE members.
assert definitions[0].startswith('CREATE TABLE members(')
assert len(seeds)==3
audit = """SELECT
 (SELECT value FROM settings WHERE key='environment') AS environnement,
 (SELECT count(*) FROM sqlite_schema WHERE type='table' AND name NOT GLOB '_cf_*' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_sql_*') AS tables_apam,
 (SELECT count(*) FROM sqlite_schema WHERE type='trigger' AND name IN ('fuel_validate','fuel_apply','fuel_no_delete','fuel_no_change','protect_last_admin')) AS protections,
 (SELECT count(*) FROM aircraft) AS avions,
 (SELECT count(*) FROM members) AS membres,
 (SELECT count(*) FROM sessions) AS sessions;"""
init = '\n'.join(definitions+seeds+lines(marker))+'\n'
db = sqlite3.connect(':memory:')
db.execute('PRAGMA foreign_keys=ON')
db.execute('CREATE TABLE _cf_KV (k TEXT)')
db.executescript(init)
assert db.execute(audit).fetchone()==('production',13,5,3,0,0)
assert db.execute('PRAGMA foreign_key_check').fetchall()==[]
expected = sqlite3.connect(':memory:')
expected.executescript(schema+marker)
def tables(c):
    return [x for x in c.iterdump() if '_cf_KV' not in x]
assert tables(expected)==tables(db)
test = sqlite3.connect(':memory:')
test.executescript(schema+(root/'003-preview-marker.sql').read_text())
test.execute("INSERT INTO members(uid,email,name) VALUES('fake','fake@example.invalid','Test')")
for existing in (db,test):
    before = list(existing.iterdump())
    try:
        existing.executescript(init)
    except sqlite3.OperationalError as e:
        assert 'members already exists' in str(e)
    else:
        raise AssertionError('La base existante doit être refusée')
    assert before==list(existing.iterdump())
(root/'console-production-neuve.sql').write_text(init+audit+'\n')
print('SQLite : schéma conforme, refus de la réexécution et de la base test, résultat',db.execute(audit).fetchone())
