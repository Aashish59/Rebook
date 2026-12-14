import { useState, useEffect, useRef } from "react";
import { useNavigate, Link, useParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";

function EditBook() {
  const navigate = useNavigate(); // Used to redirect after saving
  const fileInputRef = useRef(null);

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
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  const { book_id } = useParams();
  useEffect(() => {
    async function fetchBookDetail() {
      try {
        const response = await axios.get(`${API_BASE_URL}/books/${book_id}`);
        // Handles either direct object { id, title... } or wrapped { book: { ... } }
        const book = response.data

        setFormData({
          title: book.title,
          author: book.author,
          price: book.price,
          description: book.description ?? "",
          is_available: book.is_available,
          condition: book.condition,
          genre: book.genre ?? "",
          image_URL: book.image_URL && !book.image_URL.includes("/uploads") ? book.image_URL : "",

        });
        setPreviewUrl(book.image_URL || null);

      } catch (err) {
        console.error("Failed to fetch book details:", err);
        setError("Could not load book details.");
      } finally {
        setLoading(false);
      }
    }

    fetchBookDetail();
  }, [book_id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true)

    try {
      //Converting price from string to number
      const payload = new FormData();

      Object.entries(formData).forEach(([key, value]) => {
        if (key == "image_URL" && !value.trim()) return;
        payload.append(key, key == "price" ? Number(value) : value)

      });

      if (imageFile) {
        payload.append("image", imageFile)
      }





      await axios.patch(`${API_BASE_URL}/books/${book_id}`, payload)
      navigate(`/book/${book_id}`)
    }
    catch (err) {
      console.error("Failed to create book", err);
      setError("Failed to update a book. Please check the inputs and try again")
    } finally {
      setSubmitting(false);
    }
  }
  function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setFormData((prev) => ({ ...prev, image_URL: "" }));
  }


  //Whenever a user types a letter or clicks a checkbox, React automatically passes an event object (e) into handleChange.Name:attribute, value: Expmple(Aashish), type:data type, and checbox: True or False
  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ //Need to research more about prev
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    })
    );

    if (name == "image_URL") {
      setImageFile(null);
      setPreviewUrl(value.trim() ? value : null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }

  }
  if (loading) {
    return <p>Loading book details...</p>;
  }

  return (<div className="form-container">
    <Link to="/books" className="back-link">
      ← Back to all books
    </Link>

    <div className="form-card">
      <h2>Edit Book</h2>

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
          <label htmlFor="image">Replace Cover photo</label>
          <input
            ref={fileInputRef}
            id="image"
            name="image"
            type="file"
            accept="image/png, image/jpeg, image/webp"
            onChange={handleFileChange}
          />
        </div>
        <div className="form-group">
          <label htmlFor="image_URL">Cover Image URL</label>
          <input
            id="image_URL"
            name="image_URL"
            type="url"
            value={formData.image_URL}
            onChange={handleChange}
            placeholder="Enter image URL"
          />
        </div>
        {previewUrl && (
          <div className="image-preview-box">
            <p>Cover Preview:</p>
            <img src={previewUrl} alt="Book cover preview" />
          </div>
        )}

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
            id="is_available"
            name="is_available"
            type="checkbox"
            checked={formData.is_available}
            onChange={handleChange}
          />
          <label htmlFor="is_available">Available for sale</label>
        </div>

        <button type="submit" className="submit-btn" disabled={submitting}>
          {submitting ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  </div>
  );
}
export default EditBook









