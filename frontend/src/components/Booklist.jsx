import { useState, useEffect } from "react"
import axios from "axios"
import { API_BASE_URL } from "../util";
import BookCard from "./BookCard";

function Booklist() {
  const [books, setBooks] = useState([]);/*UseState:to store our information that we are gonna get tfrom the backend*/
  const [loading, setLoading] = useState(true);/* When the page first opens, books is an empty array [] until the backend replies. Adding a loading state prevents the user from seeing a blank list while waiting:*/


  useEffect(() => {
    async function fetchbooks() {
      try {
        const response = await axios.get(`${API_BASE_URL}/books/`);
        setBooks(response.data)
      }
      catch (error) {
        console.error("Failed to fetch all books", error)
      }
      finally {
        setLoading(false);
      }

    }

    fetchbooks();
  }, []);

  if (loading) return <p>Loading books...</p>

  return (
    <div>
      <h1>Available books</h1>

      {books.length === 0 ? (
        <p>No books available</p>
      ) : (
        <div className="book-grid">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          )
          )}
        </div>

      )}
    </div>
  );
}

export default Booklist