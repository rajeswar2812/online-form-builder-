import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function CreateForm() {
  const navigate = useNavigate();
  // Form title state
  const [title, setTitle] = useState("");

  // Fields array state
  const [fields, setFields] = useState([]);

  // Add new field
  const addField = () => {
    setFields([...fields, { label: "", type: "text" }]);
  };

  // Update field label/type
  const updateField = (index, key, value) => {
    const updated = [...fields];
    updated[index][key] = value;
    setFields(updated);
  };

  // Remove field
  const removeField = (index) => {
    const updated = fields.filter((_, i) => i !== index);
    setFields(updated);
  };

  // Save form to backend
  const saveForm = async () => {
    // Validation
    if (!title.trim()) {
      alert("Enter form title");
      return;
    }

    if (fields.length === 0) {
      alert("Add at least one field");
      return;
    }

    for (let field of fields) {
      if (!field.label.trim()) {
        alert("Enter all field labels");
        return;
      }
    }

    try {
      const res = await api.post("/forms", {
        title,
        fields,
      });

      alert("Form Saved! ID: " + res.data.id + "\nRedirecting you to fill the form...");

      // Clear form after save
      setTitle("");
      setFields([]);

      // Redirect to fill the just-created form
      navigate(`/fill/${res.data.id}`);
    } catch (error) {
      console.log(error);
      alert(error.response?.data?.error || "Error saving form");
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Create Form</h2>

        {/* Form Title */}
        <label>Form Title</label>
        <input
          type="text"
          placeholder="Enter form title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        {/* Add Field Button */}
        <button className="btn btn-primary" onClick={addField}>
          Add Field
        </button>

        <br />
        <br />

        {/* Fields List */}
        {fields.map((field, index) => (
          <div className="field-row" key={index}>
            <input
              type="text"
              placeholder="Field Label"
              value={field.label}
              onChange={(e) =>
                updateField(index, "label", e.target.value)
              }
            />

            <select
              value={field.type}
              onChange={(e) =>
                updateField(index, "type", e.target.value)
              }
            >
              <option value="text">Text</option>
              <option value="email">Email</option>
              <option value="number">Number</option>
            </select>

            <button
              className="btn btn-danger"
              onClick={() => removeField(index)}
            >
              X
            </button>
          </div>
        ))}

        <br />

        {/* Save Button */}
        <button className="btn btn-primary" onClick={saveForm}>
          Save Form
        </button>
      </div>
    </div>
  );
}