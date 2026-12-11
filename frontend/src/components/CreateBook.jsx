import { useState, useRef } from "react"; //useRef hook to grab the <input type="file" /> element and wipe out its .value = "" the moment the user types into the URL box.
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../util";

function CreateBook() {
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

  //Whenever a user types a letter or clicks a checkbox, React automatically passes an event object (e) into handleChange.Name:attribute, value: Expmple(Aashish), type:data type, and checbox: True or False
  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ //Need to research more about prev
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    })
    );
    if (name === "image_URL") {
      setImageFile(null);
      setPreviewUrl(value.trim() ? value : null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }


    }
  }

  function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));//URL.createObjectURL(file): A built-in browser function that creates a temporary local URL pointing directly to the photo in your computer's memory so React's <img> tag can display it instantly without uploading it yet.
    // Clear the URL box so there's no confusion about which image will be used
    setFormData((prev) => ({ ...prev, image_URL: "" }));

  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!imageFile && !formData.image_URL.trim()) {
      setError("Please select a book cover photo.");
      return;
    }

    setSubmitting(true);

    try {
      //Converting price from string to number
      const payload = new FormData();
      Object.entries(formData).forEach(([key, value]) => {//• Object.entries(formData).forEach(...): Automatically loops through every key-value pair in your formData state (["title", "..."], ["author", "..."], etc.) and calls payload.append(key, value) so you don't have to write 7 separate .append() lines.
        payload.append(key, key === "price" ? Number(value) : value);
      })

      if (imageFile) {
        payload.append("image", imageFile);
      }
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
          <label htmlFor="image">Cover Image</label>
          <input
            ref={fileInputRef}
            id="image"
            name="image"
            type="file"
            accept="image/png, image/jpeg, image/webp"
            onChange={handleFileChange}
            placeholder="Enter image URL"
          />
        </div>
        <div className="form-group">
          <label htmlFor="image_URL">Or Paste Image URL</label>
          <input

            id="image_URL"
            name="image_URL"
            type="url"
            value={formData.image_URL}
            onChange={handleChange}
            placeholder="https://example.com"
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
          <label htmlFor="is_Available">Available for sale</label>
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