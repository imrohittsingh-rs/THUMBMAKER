from sqlmodel import SQLModel, Field, Session, create_engine, select #type: ignore


class User(SQLModel, table=True):
  __tablename__ = "users"
  
  id: int | None = Field(default=None, primary_key=True)
  name: str
  age: int
  email: str

# create DB
engine = create_engine("sqlite:///database.db")

# creates Tables in this DB using the SQLModel classes defined above
SQLModel.metadata.create_all(engine)

# Session is used to interact with the database
session = Session(engine)

user1 = User(
  name="Rohit",
  age=22,
  email="rohit@gmail.com"
)

user2 = User(
  name="Aaditya",
  age=22,
  email="aaditya@gmail.com"
)

user3 = User(
  name="Deepak",
  age=23,
  email="deepak@gmail.com"
)

# 1. Write data to the database using a Session

# --- Method 1 (add and commit each user separately)

# with session:
#   session.add(user1)
#   session.commit()
#   session.refresh(user1)
#   session.add(user2)
#   session.commit()
#   session.refresh(user2)


MyUsers = [
  User(name="Rohit", age=22, email="rohit@gmail.com"),
  User(name="Aaditya", age=22, email="aaditya@gmail.com"),
  User(name="Deepak", age=23, email="deepak@gmail.com"),
]

# --- Method 2 (add all users and commit once)

# with session:
#   session.add_all(MyUsers)
#   session.commit()
#   for user in MyUsers:
#     session.refresh(user)





# 2. Read, Update, and Delete data from the database using a Session

with session:
    # SELECT * FROM users;
    statement = select(User)
    users = session.exec(statement).all()
print(users)

# with session:
#   # SELECT * FROM users WHERE age > 22;
#   statement = select(User).where(User.age > 22)
#   users = session.exec(statement).all()
# print(users)

# with session:
#   # SELECT * FROM users WHERE age > 22 AND name = "Deepak";
#   statement = select(User).where((User.age > 22) & (User.name == "Deepak"))
#   users = session.exec(statement).all()
# print(users)

# with session:
#   # SELECT * FROM users WHERE age < 21 OR name = "Aaditya";
#   statement = select(User).where((User.age < 21) | (User.name == "Aaditya"))
#   users = session.exec(statement).all()
# print(users)




# with session:
#   # UPDATE users SET name = "Rohit Singh" WHERE id = 1;
#   user = session.get(User, 1)
#   user.name = "Rohit Singh"
  

#   session.add(user)
#   session.commit()
#   session.refresh(user)
#   print(f"User with ID 1 updated: {user.name}, {user.age}, {user.email}")
  

# with session:
#   # DELETE FROM users WHERE id = 1;
#   user = session.get(User, 1)
#   if user:
#     print(f"User with ID 1: {user.name}, {user.age}, {user.email}")
#     session.delete(user)
#     session.commit()
#     print(f"User with ID 1 deleted.")



