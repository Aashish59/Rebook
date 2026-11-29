import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";

function CreateBook() {
  const navigate = useNavigate(); // Used to redirect after saving

  // 1. Store form inputs in React state
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    price: "",
    description: "",
    is_available: true,
    condition: "Good",
    genre: "",
    image_URL: "",

  });

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  //Whenever a user types a letter or clicks a checkbox, React automatically passes an event object (e) into handleChange.Name:attribute, value: Expmple(Aashish), type:data type, and checbox: True or False
  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ //Need to research more about prev
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    })
    );
  }

  async function handleSubmit(e) {
    e.preventDefault(true);
    setError(null);
    setSubmitting(true)

    try {
      //Converting price from string to number
      const payload = {
        ...formData,
        price: Number(formData.price),
      };

      await axios.post(`${API_BASE_URL}/books/create`, payload)
      navigate("/books")
    }
    catch (err) {
      console.error("Failed to create book", err);
      setError("Failed to add book. Please check the inputs and try again")
    } finally {
      setSubmitting(false);
    }
  }
  return (<div className="form-container">
    <Link to="/books" className="back-link">
      ← Back to all books
    </Link>

    <div className="form-card">
      <h2>List a Pre-Loved Book</h2>

      {error && <p className="error-msg">{error}</p>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="title">Book Title *</label>
          <input
            id="title"
            name="title"
            type="text"
            required
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g., The Alchemist"
          />
        </div>

        <div className="form-group">
          <label htmlFor="author">Author *</label>
          <input
            id="author"
            name="author"
            type="text"
            required
            value={formData.author}
            onChange={handleChange}
            placeholder="e.g., Paulo Coelho"
          />
        </div>

        <div className="form-group">
          <label htmlFor="price">Price (NPR) *</label>
          <input
            id="price"
            name="price"
            type="number"
            min="1"
            required
            value={formData.price}
            onChange={handleChange}
            placeholder="e.g., 450"
          />
        </div>
        <div className="form-group">
          <label htmlFor="genre">Genre</label>
          <input
            id="genre"
            name="genre"
            type="text"
            value={formData.genre}
            onChange={handleChange}
            placeholder="Fantasy, Scifi"
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows="4"
            value={formData.description}
            onChange={handleChange}
            placeholder="Edition, or notes about the book..."
          />
        </div>
        <div className="form-group">
          <label htmlFor="image_URL">Cover Image URL</label>
          <input
            id="image_URL"
            name="image_URL"
            type="text"
            required
            value={formData.image_URL}
            onChange={handleChange}
            placeholder="Enter image URL or text"
          />
        </div>

        <div className="form-group">
          <label htmlFor="condition">Condition *</label>
          <select
            id="condition"
            name="condition"
            value={formData.condition}
            onChange={handleChange}
          >
            <option value="Like New">Like New</option>
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
            <option value="Worn">Worn</option>
          </select>
        </div>





        <div className="form-group checkbox-group">
          <input
            id="isAvailable"
            name="isAvailable"
            type="checkbox"
            checked={formData.is_available}
            onChange={handleChange}
          />
          <label htmlFor="isAvailable">Available for sale</label>
        </div>

        <button type="submit" className="submit-btn" disabled={submitting}>
          {submitting ? "Saving..." : "Add Book"}
        </button>
      </form>
    </div>
  </div>
  );
}
export default CreateBook