from datetime import datetime
from sqlalchemy import Column,Integer, String,JSON,Boolean,Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship

from db.database import Base

class User(Base):
  __tablename__="users"
  id = Column(Integer, primary_key=True, index=True, nullable=False)
  user_name = Column(String, unique=True, index=True, nullable=False)
  email = Column(String, unique=True, index=True, nullable=False)
  hashed_password = Column(String, nullable=False)
  books_for_sale= relationship(
    "Book",
    back_populates="seller", #Using back_populate so when one side changes the other side change automatically in the database
    foreign_keys="Book.seller_id",
  )
  books_bought = relationship(
    "Book",
    back_populates="buyer",
    foreign_keys="Book.buyer_id",#Book with a capital b cause everything inside relationship is a python layer 
    
    
  )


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

  seller_id = Column(Integer, ForeignKey("users.id"),nullable=False)# Users with a small u cause we are using sql and they dont understand the class but the table. Foreign key:storing primary key of user table
  buyer_id = Column(Integer, ForeignKey("users.id"), nullable=True) 

  seller= relationship(
    "User",
    back_populates="books_for_sale", 
    foreign_keys=[seller_id],
  )
  buyer = relationship(
    "User",
    back_populates="books_bought",
    foreign_keys=[buyer_id],

    
    
  )

class Order(Base):
  __tablename__="orders"
  id = Column(Integer, primary_key=True, index=True)
  book_id = Column(Integer, ForeignKey("Books.id"), nullable=False)
  buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
  seller_id = Column(Integer, ForeignKey("users.id"), nullable=False)
  total_amount = Column(Integer, nullable=False)
  shipping_address = Column(String, nullable=False)
  phone_number = Column(String, nullable=False)
  payment_method = Column(String, default="Cash on Delivery")
  status = Column(String, default="Confirmed")
  created_at = Column(DateTime, default=datetime.utcnow)

  




