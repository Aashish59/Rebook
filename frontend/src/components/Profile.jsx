import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";
import { useAuth } from "../context/AuthContext";
import BookCard from "./BookCard";

function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [listedBooks, setListedBooks] = useState([]);
  const [purchasedBooks, setPurchasedBooks] = useState([]);
  const [sellerOrders, setSellerOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("listed");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    async function fetchUserBooks() {
      try {
        const [listingRes, purchaseRes, orderRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/books/my-listings`),
          axios.get(`${API_BASE_URL}/books/my-purchases`),
          axios.get(`${API_BASE_URL}/books/seller-orders`),
        ]);
        setListedBooks(listingRes.data);
        setPurchasedBooks(purchaseRes.data);
        setSellerOrders(orderRes.data);
      } catch (err) {
        console.error("Failed to fetch book", err);
      } finally {
        setLoading(false);
      }
    }

    fetchUserBooks();
  }, [user, navigate]);

  async function handleMarkDelivered(orderId) {
    try {
      await axios.post(`${API_BASE_URL}/books/orders/${orderId}/deliver`);

      setSellerOrders((prevOrders) =>
        prevOrders.map((order) =>
          order.id === orderId ? { ...order, status: "Delivered" } : order
        )
      );
    } catch (err) {
      console.err("Failed to mark as delivered", err)
      alert(err.response?.data?.detail || "Could not update order status.");

    }

  }
  if (!user) return null;
  if (loading) return <p>Loading profile...</p>;

  const displayedBooks =
    activeTab === "listed" ? listedBooks : purchasedBooks;

  const pendingDeliveriesCount = sellerOrders.filter((order) => order.status !== "Delivered").length;

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div>
          <h1>{user.user_name}</h1>
          <p className="profile-email">{user.email}</p>
        </div>
        <div className="profile-stats">
          <div className="stat-box">
            <span className="stat-number">{listedBooks.length}</span>
            <span className="stat-label">Listed</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{pendingDeliveriesCount}</span>
            <span className="stat-label">To deliver</span>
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
          className={activeTab === "listed" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("listed")}
        >
          My Listings ({listedBooks.length})
        </button>
        <button
          type="button"
          className={activeTab === "purchased" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("purchased")}
        >
          Purchased Books ({purchasedBooks.length})
        </button>
        <button
          type="button"
          className={activeTab === "deliveries" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("deliveries")}
        >
          Orders to Deliver ({pendingDeliveriesCount})
        </button>
        <Link
          to="/create"
          className="create-book-btn"
          style={{ marginLeft: "auto" }}
        >
          + List New Book
        </Link>
      </div>

      {activeTab === "deliveries" ? (
        sellerOrders.length === 0 ? (
          <p className="empty-state">No books sold yet — nothing to deliver.</p>
        ) : (
          <div className="orders-list">
            {sellerOrders.map((order) => (
              <div key={order.id} className="order-card">
                <div className="order-card-header">
                  <div>
                    <h3>{order.book_title}</h3>
                    <span className="order-date">
                      Order #{order.id} {" "}
                      {new Date(order.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="badge badge-available">
                    {order.payment_method}  NPR {order.total_amount}
                  </span>
                  <span
                    className={`badge ${order.status === "Delivered" ? "badge-delivered" : "badge-pending"
                      }`}
                  >
                    {order.status}
                  </span>
                </div>
                <div className="order-delivery-details">
                  <p>
                    <strong>Buyer Name:</strong> {order.buyer_name}
                  </p>
                  <p>
                    <strong>Phone Number:</strong>{" "}
                    <a href={`tel:${order.phone_number}`}>
                      {order.phone_number}
                    </a>
                  </p>
                  <p>
                    <strong>Delivery Address:</strong> {order.shipping_address}
                  </p>
                </div>
                {order.status !== "Delivered" && (
                  <div style={{ marginTop: "16px", paddingTop: "14px", borderTop: "1px solid var(--border)" }}>
                    <button
                      type="button"
                      className="deliver-btn"
                      onClick={() => handleMarkDelivered(order.id)}>
                      Mark as Delivered

                    </button>
                  </div>
                )}

              </div>
            ))}
          </div>
        )
      ) : displayedBooks.length === 0 ? (
        <p className="empty-state">
          {activeTab === "listed"
            ? "You have not listed any books yet."
            : "You have not purchased any books yet."}
        </p>
      ) : (
        <div className="book-grid">
          {displayedBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Profile;
