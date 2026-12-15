from typing import Optional, Literal
from pydantic import BaseModel,Field,field_validator,ConfigDict,HttpUrl,EmailStr
from fastapi import UploadFile


class CreateBook(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )
    title: str = Field(min_length=1)
    author: str = Field(min_length=1)
    price: int = Field(gt=0)
    genre: Optional[str] = None
    condition: Literal[
        "Like New", "Good", "Fair", "Worn"
    ]
    description: Optional[str] = None
    image_URL: Optional[str] = None
    is_available: bool = True


class BookOut(CreateBook):
  id:int
  seller_id:int
  buyer_id:Optional[int]= None



class UpdateBook(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )
    title: Optional[str] = None
    author: Optional[str] = None
    price: Optional[int] = Field(default=None, gt=0)
    genre: Optional[str] = None
    condition: Optional[
        Literal["Like New", "Good", "Fair", "Worn"]
    ] = None
    description: Optional[str] = None
    image_URL: Optional[str] = None
    is_available: Optional[bool] = None


class PaginatedBooksOut(BaseModel):
    model_config= ConfigDict(
        extra="forbid",
        str_strip_whitespace= True
    )
    items: list[BookOut]
    total: int
    page:int
    limit:int
    total_pages:int


  



    
    




