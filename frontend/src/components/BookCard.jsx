import { Link } from "react-router-dom";
import Booklist from "./Booklist";
function BookCard({ book }) {
  return (
    <div className="book-card">
      <h2>{book.title}</h2>
      <p>Author:{book.author}</p>
      <p>Price:{book.price}</p>
      <p>Conditon:{book.condition}</p>
      <p>Availability:{book.is_available ? "Available" : "Sold"}</p>
      <Link to={`/book/${book.id}/`} className="edit-btn">
        View full information
      </Link>

    </div>
  )

}

export default BookCard