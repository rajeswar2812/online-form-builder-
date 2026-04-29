// Layout Component
// Provides consistent navigation structure and styling across all pages
// Uses React Router to render nested page content and active route highlighting

import { NavLink, Outlet } from "react-router-dom";
import { FaHome, FaPlusCircle, FaClipboardList } from "react-icons/fa";

/**
 * Navigation Items Array
 * Defines the links, labels, and icons for the main navigation menu
 * Each item corresponds to a different page in the application
 */
const navItems = [
  { to: "/", label: "Home", icon: <FaHome /> },
  { to: "/create", label: "Create Form", icon: <FaPlusCircle /> },
  { to: "/responses", label: "Responses", icon: <FaClipboardList /> },
];

/**
 * Layout Component
 * Wrapper component that provides:
 * - Sticky navbar with branding and navigation
 * - Glassmorphism background effects
 * - Page content area that renders nested routes via <Outlet />
 * 
 * Structure:
 * - app-shell: Container div with background overlay
 * - site-nav: Persistent navigation bar
 * - page-content: Main content area where page components render
 */
export default function Layout() {
  return (
    <div className="app-shell">
      {/* Background overlay with gradient effects for premium look */}
      <div className="bg-overlay" />
      
      {/* Sticky Navigation Bar */}
      <nav className="site-nav">
        {/* Brand Section: Logo and app title */}
        <div className="brand-link">
          <div className="brand-mark">OFB</div> {/* OFB = Online Form Builder */}
          <div>
            <h1>Online Form Builder</h1>
            <p>Create forms, collect responses, and impress judges.</p>
          </div>
        </div>
        
        {/* Navigation Links */}
        <div className="nav-links">
          {/* Loop through navigation items and create NavLinks */}
          {/* NavLink automatically highlights when the route is active */}
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link" // Apply 'active' class when route matches
              }
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
      
      {/* Main Content Area */}
      {/* <Outlet /> renders the nested route component here (Home, CreateForm, etc.) */}
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
