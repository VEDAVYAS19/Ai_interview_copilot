"""Run SQL migration files against DATABASE_URL from app.core.config

Usage:
  python run_migration.py add_username_migration.sql

This script will execute the SQL file contents against the configured database.
"""
import sys
from pathlib import Path
from sqlalchemy import create_engine

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.core.config import DATABASE_URL


def run_sql_file(path: str):
    sql = Path(path).read_text()
    engine = create_engine(DATABASE_URL)
    with engine.connect() as conn:
        print(f"Running migration: {path}")
        with conn.begin():
            conn.exec_driver_sql(sql)
        print("Migration finished.")


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Usage: python run_migration.py <sql-file>")
        sys.exit(1)
    run_sql_file(sys.argv[1])
