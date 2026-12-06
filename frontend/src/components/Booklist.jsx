import { useState, useEffect } from "react"
import { Link, useNavigate } from "react-router-dom";
import axios from "axios"
import { API_BASE_URL } from "../util";
import BookCard from "./BookCard";
import { useAuth } from "../context/AuthContext";

function Booklist() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [books, setBooks] = useState([]);/*UseState:to store our information that we are gonna get tfrom the backend*/
  const [loading, setLoading] = useState(true);/* When the page first opens, books is an empty array [] until the backend replies. Adding a loading state prevents the user from seeing a blank list while waiting:*/
  const [searchQuery, setSearchquery] = useState("");

  const [conditionFilter, setConditionFilter] = useState("All")
  const [maxPrice, setMaxPrice] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false)


  function handleListBookClick() {
    if (!user) {
      navigate("/login")
    } else {
      navigate("/books/create")
    }
  }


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

  function resetfilters() {
    setSearchquery("");
    setConditionFilter("All");
    setMaxPrice("");
    setOnlyAvailable(false)


  }

  const filteredBooks = books.filter((book) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      book.title?.toLowerCase().includes(query) ||// if we did === and not use include(query) user would not be able to search while typing for example if a user types alch it should already be searching for the alchemist
      book.author?.toLowerCase().includes(query) ||
      book.genre?.toLowerCase().includes(query)

    const matchesCondition =
      conditionFilter === "All" || book.condition === conditionFilter;


    const matchesPrice =
      maxPrice === "" || book.price <= Number(maxPrice);

    const matchesAvailability =
      !onlyAvailable || book.is_available === true;
    //Return if matches all conditions
    return matchesSearch && matchesCondition && matchesPrice && matchesAvailability;
  });


  if (loading) return <p>Loading books...</p>

  return (
    <div>
      <div className="book-list-header">
        <h1>Available Books</h1>


        <button
          type="button"
          onClick={handleListBookClick}
          className="create-book-btn"
        >
          + List Your Book
        </button>

      </div>
      <div className="filterbar">
        <input
          type="text"
          className="search-input"
          placeholder="Search by title,author or genre"
          value={searchQuery}
          onChange={(e) => setSearchquery(e.target.value)} />

        <select
          className="filter-select"
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value)}>
          <option value="All">All conditions</option>
          <option value="Like New">Like New</option>
          <option value="Good">Good</option>
          <option value="Fair">Fair</option>
          <option value="Worn">Worn</option>

        </select>
        <input
          type="number"
          className="filter-price"
          min="1"
          placeholder="Max Price(NPR)"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)} />

        <label className="filter-checkbox">
          <input type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)} /> Available Only
        </label>
        <button type="button" className="reset-btn" onClick={resetfilters}>Reset</button>
      </div>




      {filteredBooks.length === 0 ? (
        <p>No books found matching {searchQuery}</p>
      ) : (
        <div className="book-grid">
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          )
          )}

        </div>

      )}

    </div>
  );
}

export default Booklist