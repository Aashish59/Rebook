import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Cookie, Response
from sqlalchemy.orm import Session


from db.database import SessionLocal,get_db
from models.book import Book
from schemas.book import (
  CreateBook, UpdateBook, BookOut
)

router= APIRouter(
  prefix="/books",
  tags=["books"]
)

def get_session_id(session_id:Optional[str] = Cookie(None)):
  if not session_id:
    session_id = str(uuid.uuid4())
  return session_id

@router.post("/create",response_model=BookOut)
def create_book(book_data:CreateBook,db:Session=Depends(get_db)):
  new_book = Book(**book_data.model_dump(mode="json"))
  db.add(new_book)
  db.commit()
  db.refresh(new_book) # Reloads the object with the newly generated DB ID
  return new_book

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
def Delete_book(book_id:int,db:Session=Depends(get_db)):
  book=db.query(Book).filter(Book.id==book_id).first()
  if not book:
    raise HTTPException(status_code=404, detail="Book not found")
  db.delete(book)
  db.commit()
  return None

@router.patch("/{book_id}", response_model=BookOut)
def patch_book(book_id:int,book_data:UpdateBook,db:Session=Depends(get_db)):
  book=db.query(Book).filter(Book.id==book_id).first()

  if not book:
    raise HTTPException(status_code=404, detail="Book not found")

  update_data=book_data.model_dump(mode="json",exclude_unset=True)

  for key,value in update_data.items():
    setattr(book,key,value)

  db.commit()
  db.refresh(book)

  return book


  