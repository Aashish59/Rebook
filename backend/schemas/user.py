from typing import Optional
from pydantic import BaseModel,Field,ConfigDict

class CreateUser(BaseModel):# Incoming JSON from React (No from_attributes needed(ConfigDict))
  user_name: str = Field(min_length=1)
  email: Emailstr
  password:  str = Field(min_length=1)

class UserOut(BaseModel):
  model_config = ConfigDict(
    extra="forbid",
    str_strip_whitespace=True
  )
  id:int
  user_name: str 
  email: Emailstr
 
class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut
