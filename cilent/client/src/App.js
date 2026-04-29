import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home";
import CreateForm from "./pages/CreateForm";
import FillForm from "./pages/FillForm";
import Responses from "./pages/Responses";
import "./index.css";

function App() {
  return (
    <BrowserRouter>
      {/* Navbar */}
      <nav className="navbar">
        <h2>Online Form Builder</h2>

        <div>
          <Link to="/">Home</Link>
          <Link to="/create">Create Form</Link>
        </div>
      </nav>

      {/* Pages */}
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<CreateForm />} />
          <Route path="/fill/:id" element={<FillForm />} />
          <Route path="/responses/:formId" element={<Responses />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;