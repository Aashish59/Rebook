import { useState, useEffect } from "react";
import { useNavigate, Link, useParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";
import { useAuth } from "../context/AuthContext";

function Checkout() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [shippingAddress, setShippingAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");

  const deliveryFee = 100;

  useEffect(() => {
    if (!user) {
      navigate("/login")
      return
    }

    async function fetchbook() {

      try {
        const res = await axios.get(`${API_BASE_URL}/books/${id}`)
        const data = res.data.book || res.data;

        if (!data.is_available || data.seller_id === user.id) {
          navigate(`/books/${id}`);
          return;
        }
        setBook(data);
      } catch (err) {
        console.error("Failed to load book for checkout:", err)
        navigate("/books")
      } finally {
        setLoading(false)
      }

    }
    fetchbook();

  }, [id, user, navigate]);

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setSubmitting(true);


    try {
      await axios.post(`${API_BASE_URL}/books/${id}/buy`, {
        shipping_address: shippingAddress,
        phone_number: phoneNumber,
        payment_method: paymentMethod,
      });

      alert("Order placed successfully");
      navigate("/profile");
    } catch (err) {
      console.error("Checkout failed:", err);
      alert(err.response?.data?.detail || "Could not complete checkout");
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <p>Loading Checkout...</p>;
  if (!book) return null;

  const totalAmount = Number(book.price) + deliveryFee;

  return (
    <div className="checkout-page">
      <Link to={`/books/${id}`} className="back-link">
        Back to book details
      </Link>

      <div className="checkout-grid">
        <form className="checkout-form" onSubmit={handlePlaceOrder}>
          <h2>Delivery Details</h2>

          <label>
            Full name
            <input type="text" value={user.user_name} disabled />
          </label>

          <label >
            Phone Number
            <input
              type="tel"
              placeholder="e.g. 98XXXXXXXX"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              required
            />
          </label>

          <label >
            Delivery Address
            <textarea
              rows="3"
              placeholder="Street, Area, City (e.g. Baneshwor, Swayambhu)"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              required
            />
          </label>

          <label>
            Payment Method
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="Cash on Delivery">Cash on delivery</option>
              <option value="eSewa">eSewa</option>
              <option value="Khalti">Khalti</option>

            </select>
          </label>
          <button type="submit" className="buy-btn" disabled={submitting}>
            {submitting
              ? "Placing Order..."
              : `Confirm Order(NPR${totalAmount})`}
          </button>
        </form>

        <div className="order-summary">
          <h3>Order Summary</h3>
          <div className="summary-book">
            {book.image_URL && (
              <img src={book.image_URL} alt={book.title} />
            )}
            <div>
              <h4>{book.title}</h4>
              <p>By {book.author}</p>
              <p>Condition:{book.condition}</p>
            </div>
          </div>
          <div className="summary-row">
            <span>Book price</span>
            <span>NPR{deliveryFee}</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total </span>
            <span>NPR {totalAmount}</span>
          </div>


        </div>


      </div>
    </div>
  );




}

export default Checkout