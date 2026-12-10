import uuid
import hashlib
import base64
import json
import requests
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Cookie, Response
from sqlalchemy.orm import Session
from db.database import SessionLocal,get_db
from auth import hash_password,verify_password,create_access_token, get_current_user
from models.book import Book,User,Order
from schemas.book import (
    CreateBook, UpdateBook, BookOut
  )

from schemas.orders import(
  OrderOut, CheckoutCreate,SellerOrderOut
)
from schemas.user import (
    Token, UserOut, CreateUser
  )

router= APIRouter(
    prefix="/books",
    tags=["books"]
)
auth_router = APIRouter(
    prefix="/auth", 
    tags=["auth"]
)

def get_session_id(session_id:Optional[str] = Cookie(None)):
    if not session_id:
      session_id = str(uuid.uuid4())
    return session_id

@auth_router.post("/register",response_model=UserOut)
def register(user: CreateUser,db:Session= Depends(get_db)):
  existing= db.query(User).filter(User.email== user.email).first()
  if existing:
    raise HTTPException(status_code=400, detail="Email already resgisterd")
  new_user= User(
  user_name=user.user_name,
  email=user.email,
  hashed_password= hash_password(user.password)
)
  db.add(new_user)
  db.commit()
  db.refresh(new_user)
  return new_user

@auth_router.post("/login",response_model=Token)
def login(credentials: dict,db:Session= Depends(get_db)):
  user= db.query(User).filter(User.email==credentials.get("email")).first()
  if not user or not verify_password(credentials.get("password",""),user.hashed_password): # compares the plain password typed in React (credentials.get("password", "")) against the scrambled user.hashed_password saved in your database.
    raise HTTPException(status_code=400, detail="Invalid email or password")
  token=create_access_token({"sub":str(user.id)})
  return{"access_token":token,"token_type": "bearer","user":user}





@router.post("/create",response_model=BookOut)
def create_book(
    book_data:CreateBook,
    db:Session=Depends(get_db),
    current_user:User= Depends(get_current_user)
):
  book_data=book_data.model_dump(mode="json")
  new_book = Book(**book_data, seller_id=current_user.id)
  db.add(new_book)
  db.commit()
  db.refresh(new_book) # Reloads the object with the newly generated DB ID
  return new_book




@router.post("/{book_id}/buy",response_model=OrderOut)
def buy_book(
  book_id:int,
  checkout: CheckoutCreate,
  db:Session=Depends(get_db),
  current_user:User=Depends(get_current_user)

):
  try:
    book= db.query(Book).filter(Book.id==book_id).with_for_update().first()
    if not book:
      raise HTTPException(status_code=404, detail="Book not found")
    
    if not book.is_available:
      raise HTTPException(status_code=400, detail="Book is already sold")
      
    if book.seller_id==current_user.id:
      raise HTTPException(status_code=400, detail="You cannot buy your own book") 
    #First process
    book.is_available=False
    book.buyer_id= current_user.id

    #second process
    new_order = Order(
    book_id=book.id,
    buyer_id=current_user.id,
    seller_id=book.seller_id,
    total_amount=book.price + 100,
    shipping_address=checkout.shipping_address,
    phone_number=checkout.phone_number,
    payment_method=checkout.payment_method,
    status="Confirmed"
    )
  
    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    return new_order

  except HTTPException:
    db.rollback()
    raise
  except Exception:
    db.rollback()
    raise HTTPException(status_code=500, detail="Transaction failed")



        

@router.get("/my-listings",response_model=list[BookOut])
def get_my_listing(
  db:Session = Depends(get_db),
  current_user: User=Depends(get_current_user)
):
  return db.query(Book).filter(Book.seller_id == current_user.id).all()

@router.get("/my-purchases",response_model=list[BookOut])
def get_my_listing(
  db:Session = Depends(get_db),
  current_user: User=Depends(get_current_user)
):
  return db.query(Book).filter(Book.buyer_id == current_user.id).all()



@router.get("/seller-orders", response_model=list[SellerOrderOut])
def get_seller_orders(
  db:Session= Depends(get_db),
  current_user: User= Depends(get_current_user)
):
  results=(
      db.query(Order, Book.title, User.user_name)
      .join(Book, Order.book_id == Book.id)
      .join(User, Order.buyer_id == User.id).filter(
        Order.seller_id == current_user.id,
        Order.status.in_(["Confirmed","Delivered"])#When we write ==: SQLAlchemy generates WHERE orders.status = ?. SQL's = operator can only compare against one value, so passing a list crashes SQLite. • When we write .in_(["Confirmed", "Delivered"]): SQLAlchemy generates WHERE orders.status IN ('Confirmed', 'Delivered'), returning rows where status is either "Confirmed" or "Delivered" (while hiding "Pending" rows).

      )
      .order_by(Order.created_at.desc())
      .all()
  )
#Because the query asked SQLAlchemy for three separate things (db.query(Order, Book.title, User.user_name)), SQLAlchemy doesn't return clean objects. Instead, results comes back as a list of tuples (grouped items), like this: results = [
    #(<Order object(<Order id=1, phone="9841...", address="Baneshwor">)>, "The Alchemist", "Sita Sharma"),
    #(<Order object>, "Atomic Habits", "Ram Thapa")
#]FastAPI's SellerOrderOut schema expects one flat dictionary per order containing all fields together, so we loop through results to merge those three pieces into one dictionary.

  seller_orders = []#This is just an empty container where we will collect each finished order dictionary one by one.

#Unpack each tuple in the loop. On each turn of the loop, Python grabs one tuple from results and splits its three items into three readable variables:
#order → the <Order object> (which holds .id, .phone_number, .shipping_address, etc.)
#book_title → "The Alchemist"
#buyer_name → "Sita Sharma"
  for order, book_title, buyer_name in results:
    seller_orders.append({
      "id": order.id,
      "book_id": order.book_id,
      "book_title": book_title,
      "buyer_name": buyer_name,
      "phone_number": order.phone_number,
      "shipping_address": order.shipping_address,
      "total_amount": order.total_amount,
      "payment_method": order.payment_method,
      "status": order.status,
      "created_at": order.created_at,
    })
  return seller_orders

@router.post("/orders/{order_id}/deliver")
def mark_order_delivered(
  order_id:int,
  db:Session=Depends(get_db),
  current_user:User=Depends(get_current_user)
):
  order=db.query(Order).filter(Order.id==order_id).first()
  if not order:
    raise HTTPException(status_code=404, detail="Order not found")

  if order.seller_id != current_user.id:
    raise HTTPException(status_code=403, detail="Only the seller can mark this as delivered")

  if order.status=="Delivered":
    raise HTTPException(status_code=400, detail="Order is already marked as delivered")

  order.status="Delivered"
  db.commit()
  db.refresh(order)
  return order

        
@router.get("/{book_id}",response_model=BookOut)
def read_book(book_id:int,db:Session=Depends(get_db)):
  book=db.query(Book).filter(Book.id==book_id).first()
  if not book:
    raise HTTPException(status_code=404, detail="Book not found")
  return book

@router.get("/",response_model=list[BookOut])
def get_all_books(db:Session=Depends(get_db)):
  books=db.query(Book).all()
  return books



@router.delete("/{book_id}",status_code=204)
def Delete_book(
  book_id:int,
  db:Session=Depends(get_db),
  current_user:User=Depends(get_current_user)
  
  ):
  book=db.query(Book).filter(Book.id==book_id).first()
  if not book:
    raise HTTPException(status_code=404, detail="Book not found")
  if book.seller_id!=current_user.id:
    raise HTTPException(status_code=400, detail="You can only delete your own book")
  db.delete(book)
  db.commit()
  return None

@router.patch("/{book_id}", response_model=BookOut)
def patch_book(
  book_id:int,book_data:UpdateBook,
  db:Session=Depends(get_db),
  current_user:User= Depends(get_current_user)):

  book=db.query(Book).filter(Book.id==book_id).first()

  if not book:
    raise HTTPException(status_code=404, detail="Book not found")

  if book.seller_id!=current_user.id:
    raise HTTPException(status_code=400, detail="You can only update your own book")
  
  update_data=book_data.model_dump(mode="json",exclude_unset=True)

  for key,value in update_data.items():
    setattr(book,key,value)

  db.commit()
  db.refresh(book)

  return book


