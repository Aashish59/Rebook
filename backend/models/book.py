from sqlalchemy import Column,Integer, String,JSON,Boolean,Text

from db.database import Base

class Book(Base):
  __tablename__="Books"
  id = Column(Integer, primary_key=True, index=True, nullable=False)
  title = Column(String, index=True, nullable=False)
  author = Column(String, index=True, nullable=False)
  price = Column(Integer,index =True, nullable=False)
  condition= Column(String, index=True, nullable=False)
  genre = Column(String,index=True)
  description= Column(Text)
  image_URL=Column(String)
  is_available=Column(Boolean, default=True)





