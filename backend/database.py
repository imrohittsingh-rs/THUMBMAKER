from sqlmodel import create_engine, Session, SQLModel #type: ignore
from config import DATABASE_URL

engine = create_engine(
  DATABASE_URL,
  connect_args={"check_same_thread": False} # needed only for SQLite (because SQLite is a file-based database and does not support multiple threads accessing the same database file at the same time))
  if DATABASE_URL.startswith("sqlite") 
  else {}
)

def create_tables():
  SQLModel.metadata.create_all(engine)

def get_session():
  with Session(engine) as session:
    yield session

