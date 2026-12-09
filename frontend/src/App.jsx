
import './App.css'
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link
} from "react-router-dom"

import Booklist from './components/Booklist'
import BookDetail from './components/BookDetails'
import CreateBook from './components/CreateBook'
import EditBook from './components/Editbook'

// Authentication imports
import Login from './components/Login'
import Register from './components/Register'
import Profile from './components/Profile'
import { AuthProvider, useAuth } from './context/AuthContext'
import Checkout from './components/Checkout'



// Navigation component
function AuthNav() {
  const { user, logoutUser } = useAuth();

  return (
    <nav className="auth-nav">
      <Link to="/books">Browse Books</Link>

      {user ? (
        <>
          <span>Welcome, {user.user_name}</span>
          <button type="button" onClick={logoutUser}>
            Log Out
          </button>
          <Link to="/profile">My profile</Link>
        </>
      ) : (
        <>
          <Link to="/login">Log In</Link>
          <Link to="/register">Sign Up</Link>
        </>
      )}
    </nav>
  );
}


function App() {
  return (
    <Router>
      <AuthProvider>
        <div className='app-container'>
          <header>
            <h1>Find your next read</h1>
            <p>Pre loved books at affordable price</p>

            <AuthNav />
          </header>

          <main>
            <Routes>
              <Route path={"/books"} element={<Booklist />}></Route>
              <Route path={"/"} element={<Booklist />}></Route>
              <Route path={"/book/:id"} element={<BookDetail />}></Route>
              <Route path={"/profile"} element={<Profile />}></Route>
              <Route path={"/books/create"} element={<CreateBook />}></Route>
              <Route path={"/books/:book_id/edit"} element={<EditBook />}></Route>
              <Route path={"/books/:id/checkout"} element={<Checkout />}></Route>

              {/* Authentication routes */}
              <Route path={"/login"} element={<Login />}></Route>
              <Route path={"/register"} element={<Register />}></Route>
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </Router>
  )
}

export default App
