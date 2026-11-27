from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base

from core.config import settings

engine= create_engine(
  settings.DATABASE_URL
)

SessionLocal =sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base= declarative_base()

def get_db():
  db = SessionLocal()
  try:
    yield db #yield is used to provide a resource (like a db session), pause while our code uses it, and then run cleanup code (like db.close()) afterward.
  finally:
    db.close()

def create_tables():
  Base.metadata.create_all(bind=engine)#creates all the database tables defined in Python SQLAlchemy models inside your actual database.