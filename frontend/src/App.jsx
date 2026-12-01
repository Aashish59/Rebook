import './App.css'
import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import Booklist from './components/Booklist'
import BookDetail from './components/BookDetails'
import CreateBook from './components/CreateBook'
import EditBook from './components/Editbook'

function App() {


  return (
    <Router>
      <div className='app-container'>
        <header>
          <h1>Find your next read</h1>
          <p>Pre loved books at affordable price</p>
        </header>
        <main>
          <Routes>
            <Route path={"/books"} element={<Booklist />}></Route>
            <Route path={"/"} element={<Booklist />}></Route>
            <Route path={"/book/:id"} element={<BookDetail />}></Route>
            <Route path={"/books/create"} element={<CreateBook />}></Route>
            <Route path={"/books/:book_id/edit"} element={<EditBook />}></Route>
          </Routes>
        </main>

      </div>
    </Router>
  )
}

export default App
