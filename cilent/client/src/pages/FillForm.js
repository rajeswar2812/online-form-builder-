import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api";

export default function FillForm() {
  const { id } = useParams();

  const [form, setForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Load form
  useEffect(() => {
    setLoading(true);
    api
      .get(`/forms/${id}`)
      .then((res) => {
        setForm(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError("Could not load form. Make sure the form ID is correct.");
        setLoading(false);
      });
  }, [id]);

  // Submit response
  const submitForm = async () => {
    // Validate all fields are filled
    if (form.fields.some((f) => !answers[f.label])) {
      alert("Please fill in all fields before submitting.");
      return;
    }

    try {
      await api.post("/responses", {
        form_id: parseInt(id, 10), // ✅ Convert string to integer
        data: answers,
      });
      setSubmitted(true);
    } catch (err) {
      alert(
        "Submission failed: " +
          (err.response?.data?.error || err.message || "Unknown error")
      );
    }
  };

  if (loading) return <p className="loading-msg">Loading form...</p>;
  if (error) return <p className="error-msg">{error}</p>;

  if (submitted) {
    return (
      <div className="success-card">
        <h2>✅ Submitted Successfully!</h2>
        <p>Thank you for filling out <strong>{form.title}</strong>.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>{form.title}</h2>

      {form.fields.map((field) => (
        <div key={field.id} className="field-group">
          <label>{field.label}</label>
          <input
            type={field.type}
            placeholder={`Enter ${field.label}`}
            value={answers[field.label] || ""}
            onChange={(e) =>
              setAnswers({
                ...answers,
                [field.label]: e.target.value,
              })
            }
          />
        </div>
      ))}

      <button className="btn btn-primary" onClick={submitForm}>
        Submit
      </button>
    </div>
  );
}