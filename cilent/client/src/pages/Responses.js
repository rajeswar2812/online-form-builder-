import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api";

export default function Responses() {
  const { formId } = useParams();
  const [responses, setResponses] = useState([]);

  useEffect(() => {
    api.get(`/responses/${formId}`).then((res) => {
      setResponses(res.data);
    });
  }, [formId]);

  return (
    <div style={{ padding: "20px" }}>
      <h2>Responses</h2>

      {responses.length === 0 ? (
        <p>No responses yet</p>
      ) : (
        responses.map((item) => {
          const data = JSON.parse(item.data);

          return (
            <div
              key={item.id}
              style={{
                border: "1px solid gray",
                marginBottom: "10px",
                padding: "10px",
              }}
            >
              {Object.entries(data).map(([key, value]) => (
                <p key={key}>
                  <strong>{key}:</strong> {value}
                </p>
              ))}
            </div>
          );
        })
      )}
    </div>
  );
}