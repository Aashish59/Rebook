import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";
import { useAuth } from "../context/AuthContext";

function BookDetail() {
  const { id } = useParams(); // Grabs the dynamic ":id" from /books/:id
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth()
  const navigate = useNavigate()
  const [buying, setbuying] = useState(false)

  useEffect(() => {
    async function fetchBookDetail() {
      try {
        const response = await axios.get(`${API_BASE_URL}/books/${id}`);
        // Handles either direct object { id, title... } or wrapped { book: { ... } }
        setBook(response.data.book || response.data);
      } catch (err) {
        console.error("Failed to fetch book details:", err);
        setError("Could not load book details.");
      } finally {
        setLoading(false);
      }
    }

    fetchBookDetail();
  }, [id]);

  async function handleBuy() {
    if (!user) {
      navigate("/login")
      return
    }

    const confirmed = window.confirm(`Confirm the purchase of {book.title} for NPR{book.price}`)
    if (!confirmed) return;

    setbuying(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/books/${id}/buy`)
      navigate("/books")
      alert("Book purchased successfully")
    } catch (err) {
      console.error("Failed to buy book:", err)
      const message = err.response?.data?.detail || "Could not complete purchase";
      alert(message)
    } finally {
      setbuying(false)
    }

  }
  async function handleDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this book?"
    );

    if (!confirmed) return;

    try {
      await axios.delete(`${API_BASE_URL}/books/${id}`);

      navigate("/books");
    } catch (err) {
      console.error("Failed to delete book:", err);
      setError("Could not delete the book. Please try again.");
    }
  }

  if (loading) return <p>Loading book details...</p>;
  if (error) return <p>{error}</p>;
  if (!book) return <p>Book not found.</p>;

  const isOwner = user && user.id === book.seller_id;
  const is_available = book.is_available ?? true;

  return (
    <div className="book-detail">
      <Link to="/books" className="back-link">
        ← Back to all books
      </Link>

      <div className="detail-card">
        <span className={`badge ${is_available ? "badge-available" : "badge-sold"}`}>
          {is_available ? "Available" : "Sold Out"}
        </span>

        <h1>{book.title}</h1>
        <p className="detail-author">By {book.author}</p>
        <p className="detail-price">NPR {book.price}</p>

        {book.image_URL && (
          <img
            src={book.image_URL}
            alt={`Cover of ${book.title}`}
            className="detail-cover"
          />
        )}
        {/* Optional extra fields if your backend provides them */}
        {book.condition && <p><strong>Condition:</strong> {book.condition}</p>}
        {book.genre && <p><strong>Genre:</strong> {book.genre}</p>}
        {book.description && (
          <div className="detail-description">
            <h3>Description</h3>
            <p>{book.description}</p>
          </div>

        )}
        {isOwner && (
          <div className="book-actions">
            <Link
              to={`/books/${book.id}/edit`}
              className="edit-btn"
            >
              Edit Book
            </Link>

            <button
              type="button"
              className="delete-btn"
              onClick={handleDelete}
            >
              Delete Book
            </button>
          </div>
        )}
        {!isOwner && is_available && (
          <div className="book-actions">
            <button
              type="button"
              className="buy-btn"
              onClick={handleBuy}
              disabled={buying}
            >{buying ? "Processing..." : `Buy book(NPR ${book.price})`}
            </button>


          </div>
        )}
      </div>
    </div>
  );
}

export default BookDetail;