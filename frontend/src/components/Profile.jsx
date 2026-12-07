import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";
import { useAuth } from "../context/AuthContext";
import BookCard from "./BookCard";

function Profile() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [listedBooks, setListedBooks] = useState([])
  const [purchasedBooks, setPurchasedBooks] = useState([]);
  const [activeTab, setActiveTab] = useState("listed");
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    if (!user) {
      navigate("/login")
      return;
    }
    async function fetchUserBooks() { // Promise.all()Fires both GET /books/my-listings and GET /books/my-purchases at the exact same time instead of waiting for the first one to finish before starting the second.
      try {
        const [listingRes, purchaseRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/books/my-listings`),
          axios.get(`${API_BASE_URL}/books/my-purchases`)
        ]);
        setListedBooks(listingRes.data);
        setPurchasedBooks(purchaseRes.data);
      } catch (err) {
        console.error("Failed to fetch book", err)
      } finally {
        setLoading(false)
      }

    }
    fetchUserBooks()
  }, [user, navigate])//The dependency array tells React to re-run this effect if user changes. if there is no dependency there wil be unnecessary calls


  if (!user) return null;
  if (loading) return <p>Loading profile</p>

  const displayedBooks =
    activeTab === "listed" ? listedBooks : purchasedBooks;


  return (
    <div className="profile-page">
      <div className="profile-header">
        <div>
          <h1> {user.user_name}</h1>
          <p className="profile-email">{user.email}</p>
        </div>
        <div className="profile-stats">
          <div className="stat-box">
            <span className="stat-number">{listedBooks.length}</span>
            <span className="stat-label">Listed</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{purchasedBooks.length}</span>
            <span className="stat-label">Purchased</span>
          </div>
        </div>
      </div>
      <div className="profile-tabs">
        <button
          type="button"
          className={activeTab == "listed" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("listed")}
        >My Listings({listedBooks.length})
        </button>
        <button
          type="button"
          className={activeTab == "purchased" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("purchased")}
        >Purchased Books({purchasedBooks.length})
        </button>
        <Link to="/create" className="create-book-btn" style={{ marginLeft: "auto" }}>+List New Book
        </Link>
      </div>

      {displayedBooks.length === 0 ? (
        <p className="empty-state">
          {activeTab === "listed"
            ? "You have not listed any books yet" :
            "You have not purchased any books"
          }
        </p>
      ) : (
        <div className="book-grid">
          {displayedBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}

        </div>
      )}

    </div >
  )
}

export default Profile
