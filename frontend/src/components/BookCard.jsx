import { Link } from "react-router-dom";
import Booklist from "./Booklist";
function BookCard({ book }) {
  return (
    <div className="book-card">
      <h2>{book.title}</h2>
      <p>Author:{book.author}</p>
      <p>Price:{book.price}</p>
      <p>Conditon:{book.condition}</p>
      <span className={`badge ${book.is_available ? "badge-available" : "badge-sold"}`}>
        {book.is_available ? "Available" : "Sold"}
      </span>
      <Link to={`/book/${book.id}/`} className="edit-btn">
        View full information
      </Link>

    </div>
  )

}

export default BookCard