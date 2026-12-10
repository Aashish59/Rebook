from datetime import datetime
from pydantic import BaseModel, ConfigDict

class CheckoutCreate(BaseModel):
    shipping_address: str
    phone_number: str
    payment_method: str = "Cash on Delivery"

class OrderOut(BaseModel):
  model_config = ConfigDict(
    extra="forbid",
    str_strip_whitespace=True
  
  )
  id: int
  book_id: int
  buyer_id: int
  seller_id: int
  total_amount: float
  shipping_address: str
  phone_number: str
  payment_method: str
  status: str
  created_at: datetime

class SellerOrderOut(BaseModel):
  model_config = ConfigDict(
    extra="forbid",
    str_strip_whitespace=True
  
  )
  id: int      
  book_id: int
  book_title:str
  buyer_name:str
  total_amount: float
  shipping_address: str
  phone_number: str
  payment_method: str
  status: str
  created_at: datetime


  