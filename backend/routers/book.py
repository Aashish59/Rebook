import uuid
import math
import os
import shutil
from difflib import SequenceMatcher
from core.config import settings
import hashlib
import base64
import json
import requests
from typing import Optional, Annotated
from fastapi import APIRouter, Depends, HTTPException, Cookie, Response, Form, Request, UploadFile, File, Query
from sqlalchemy.orm import Session
from db.database import SessionLocal,get_db
from auth import hash_password,verify_password,create_access_token, get_current_user
from models.book import Book,User,Order
from schemas.book import (
    CreateBook, UpdateBook, BookOut, PaginatedBooksOut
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


CreateBookForm = Annotated[CreateBook, Form()] #Raw JSON cannot hold binary image files. So in React, you used new FormData(), which switches the request format to multipart/form-data—sending the text fields and the image file side by side in separate form compartments. #• Without Form(): FastAPI still looks for a JSON body, doesn't find one, and rejects the request with a 422 Unprocessable Entity ("Field required") error.• With Form() (Annotated[CreateBook, Form()]): You tell FastAPI: "Don't look for JSON—read the text fields from the incoming multipart/form-data instead and validate them with CreateBook."
UpdateBookForm = Annotated[ UpdateBook, Form()]

def get_session_id(session_id:Optional[str] = Cookie(None)):
    if not session_id:
      session_id = str(uuid.uuid4())
    return session_id

ALLOWED_IMAGE_TYPES= {"image/jpeg", "image/png", "image/webp", "image/jpg"}

def fuzzy_score(query:str, text:str) -> float: #To know the simialirty score bewtween the provided query and database (text)
  if not text:
    return 0.0

  query= query.lower().strip()
  text = text.lower()

  if query in text:
    return 1.0

  best=SequenceMatcher(None, query, text).ratio()
  for word in text.split():
    best = max(best, SequenceMatcher(None, query, word).ratio())
  return best

def save_upload_image(image: UploadFile, request: Request) -> str:
    if image.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Only JPG, PNG, and WEBP images are allowed."
    )
    ext = os.path.splitext(image.filename)[1].lower()
    unique_filename = f"{uuid.uuid4()}{ext}"#Combines a fresh random UUID with the extension to create a safe, unique filename like "a3f8c210-91b4-4d2e-8a11-7c9d12345678.png".
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    with open(file_path,"wb")as buffer: #open(file_path, "wb"): Opens a new empty file on disk in Write Binary ("wb") mode (since images are binary bytes, not plain text). The with block guarantees the file closes cleanly when done.
      shutil.copyfileobj(image.file,buffer)##When a user selects a photo in React and hits submit, FastAPI receives the raw photo in a temporary holding area (image.file), which vanishes as soon as the request ends. To keep it permanently.

    base_url = str(request.base_url).rstrip("/")#request.base_url is a built-in FastAPI/Starlette property that automatically reads the scheme (http/https), host, and port from the incoming HTTP request—without you needing to hardcode http://localhost:8000 anywhere in your Python code.
    return f"{base_url}/uploads/{unique_filename}"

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
    book_data:CreateBookForm,
    request:Request,
    db:Session=Depends(get_db),
    image: Optional[UploadFile] = File(None),
    current_user:User= Depends(get_current_user)
):
  data = book_data.model_dump()
  if image and image.filename:
    data["image_URL"] = save_upload_image(image, request)
    
  elif not data.get("image_URL"):
        raise HTTPException(status_code=400, detail="Please provide an image file or an image URL.")
  

  
  new_book = Book(**data, seller_id=current_user.id)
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

@router.get("/",response_model=PaginatedBooksOut)
def get_all_books(
  q:Optional[str]=Query(None, description="Fuzzy search query"),#Query: Reading Search query for the browser, fastapi package
  condition:Optional[str]= Query(None),
  max_price:Optional[int]=Query(None, ge=1),
  only_available:bool = Query(False),
  page:int = Query(1,ge=1),
  limit:int = Query(8,ge=1, le=50),
  db:Session=Depends(get_db)):

  query= db.query(Book)

  if condition and condition != "All":
    query = query.filter(Book.condition == condition)

  if max_price is not None:
    query = query.filter(Book.price <= max_price)
  
  if only_available:
    query=query.filter(Book.available <= True)

  books = query.all()

  if q and q.strip():#q:provided query and .strip: checks that the user didn't just type spaces (like "   "). In Python, "   " counts as True, which would waste time running fuzzy search against empty spaces and match random words. q.strip() turns "   " into "" (False), skipping fuzzy search cleanly.

    scored_books=[]
    for book in books:
      title_score = fuzzy_score(q, book.title)
      author_score= fuzzy_score(q, book.author)
      genre_score= fuzzy_score(q, book.genre or "")

      best_score=max(title_score, author_score * 0.95, genre_score * 0.9)

      if best_score >= 0.55:
        scored_books.append((best_score, book))
    
    scored_books.sort(key=lambda item:item[0], reverse =True)#When you sort a list of pairs like [(0.62, BookA), (1.00, BookB)], Python asks: "Which part of each pair should I sort by?" Instead of writing a full helper function, you hand .sort() a one-line lambda.#• lambda item: means "take one pair from the list and call it item" (for example, (1.00, BookB))• item[0] means "return the first thing inside that pair" (1.00, the score).
    #Saves from writing a whole helper function i.e def get_score(item): 
    #return item[0]
    #scored_books.sort(key=get_score, reverse=True)
    books=[book for _, book in scored_books]#for _, book in scored_books: Loops through each pair in scored_books and splits it into two variables—the score (named _ because we ignore it) and the book.

  else:

    books.sort(key=lambda b: b.id, reverse=True)#books.sort(key=lambda b: b.id, reverse=True) sorts your list of books in descending order by their database ID so the newest books appear first.

  total= len(books)
  total_pages = max(1, math.ceil(total/limit))
  start= (page - 1) * limit
  end = start + limit
  paginated_items = books[start:end]

  return{
    "items": paginated_items,
    "total": total,
    "page": page,
    "limit": limit,
    "total_pages": total_pages,
  }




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
  book_id:int,
  book_data:UpdateBookForm,
  request:Request,
  db:Session=Depends(get_db),
  image: Optional[UploadFile] = File(None),
  current_user:User= Depends(get_current_user)):

  book=db.query(Book).filter(Book.id==book_id).first()

  if not book:
    raise HTTPException(status_code=404, detail="Book not found")

  if book.seller_id!=current_user.id:
    raise HTTPException(status_code=400, detail="You can only update your own book")
  
  update_data=book_data.model_dump(exclude_unset=True)

  for key,value in update_data.items():
    setattr(book,key,value)

  if image and image.filename:
    old_image_url=book.image_URL
    book.image_URL = save_upload_image(image, request)

    if old_image_url and "/uploads/" in old_image_url:
      old_filename = old_image_url.split("/uploads/")[-1]#Extracts just the filename from the full URL: .split("/uploads/") splits "http://localhost:8000/uploads/abc-123.jpg" into ["http://localhost:8000", "abc-123.jpg"], and [-1] grabs the last piece ("abc-123.jpg")
      old_file_path = os.path.join(settings.UPLOAD_DIR, old_filename)#• Combines your upload folder ("uploads") with "abc-123.jpg" to get "uploads/abc-123.jpg".

      if os.path.exists(old_file_path):
        os.remove(old_file_path)

  db.commit()
  db.refresh(book)

  return book


