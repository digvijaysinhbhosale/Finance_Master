import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, NavLink, useLocation } from "react-router-dom";
import Dashboard from "./pages/D.jsx";
import Categories from "./pages/Categories";
import Heads from "./pages/Heads";
import Ledgers from "./pages/Ledgers";
import Settings from "./pages/Settings";
import Info from "./pages/Info";
import AdditionEntry from "./pages/AdditionEntry";
import AdditionList from "./pages/AdditionList";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./index.css";
import pdLogo from './pd.jpg';

// Interactive Buttons Component
const InteractiveButtons = () => {
  const location = useLocation();

  const handleQuickAction = (action) => {
    switch (action) {
      case 'quick_add':
        if (location.pathname === '/categories') {
          alert('Opening Quick Category Add Form...');
        } else if (location.pathname === '/heads') {
          alert('Opening Quick Head Add Form...');
        } else if (location.pathname === '/ledgers') {
          alert('Opening Quick Ledger Add Form...');
        } else {
          alert('Quick Add: Opening quick entry form...');
        }
        break;
      case 'export_data':
        if (location.pathname === '/categories') {
          alert('Exporting Categories Data...');
        } else if (location.pathname === '/heads') {
          alert('Exporting Heads Data...');
        } else if (location.pathname === '/ledgers') {
          alert('Exporting Ledgers Data...');
        } else {
          alert('Export: Preparing data export...');
        }
        break;
      case 'print':
        window.print();
        break;
      case 'reports':
        alert('Reports: Generating reports...');
        break;
      case 'help':
        alert('Help: Opening help guide...');
        break;
      case 'refresh':
        window.location.reload();
        break;
      case 'dashboard':
        window.location.href = '/';
        break;
      default:
        break;
    }
  };

  const getButtonConfig = () => {
    const path = location.pathname;

    switch (path) {
      case '/categories':
        return [
          { label: 'Add Category', icon: 'bi-tags', color: 'success', action: 'quick_add' },
          { label: 'Export Categories', icon: 'bi-download', color: 'primary', action: 'export_data' },
          { label: 'Print List', icon: 'bi-printer', color: 'warning', action: 'print' },
          { label: 'Refresh', icon: 'bi-arrow-clockwise', color: 'info', action: 'refresh' }
        ];
      case '/heads':
        return [
          { label: 'Add Head', icon: 'bi-diagram-3', color: 'success', action: 'quick_add' },
          { label: 'Export Heads', icon: 'bi-file-earmark-excel', color: 'primary', action: 'export_data' },
          { label: 'Generate Report', icon: 'bi-graph-up', color: 'warning', action: 'reports' },
          { label: 'Refresh Data', icon: 'bi-arrow-clockwise', color: 'info', action: 'refresh' }
        ];
      case '/ledgers':
        return [
          { label: 'New Ledger', icon: 'bi-wallet2', color: 'success', action: 'quick_add' },
          { label: 'Export Ledgers', icon: 'bi-download', color: 'primary', action: 'export_data' },
          { label: 'Print Summary', icon: 'bi-printer', color: 'warning', action: 'print' },
          { label: 'Get Help', icon: 'bi-info-circle', color: 'info', action: 'help' }
        ];
      case '/addition-entry':
        return [
          { label: 'Save Entry', icon: 'bi-save', color: 'success', action: 'quick_add' },
          { label: 'Clear Form', icon: 'bi-eraser', color: 'warning', action: 'refresh' },
          { label: 'Export Data', icon: 'bi-download', color: 'primary', action: 'export_data' },
          { label: 'Help', icon: 'bi-question-circle', color: 'info', action: 'help' }
        ];
      case '/addition-list':
        return [
          { label: 'Add New', icon: 'bi-plus-circle', color: 'success', action: 'quick_add' },
          { label: 'Export List', icon: 'bi-download', color: 'primary', action: 'export_data' },
          { label: 'Print', icon: 'bi-printer', color: 'warning', action: 'print' },
          { label: 'Refresh', icon: 'bi-arrow-clockwise', color: 'info', action: 'refresh' }
        ];
      case '/settings':
        return [
          { label: 'Save Settings', icon: 'bi-save', color: 'success', action: 'quick_add' },
          { label: 'Reset', icon: 'bi-arrow-clockwise', color: 'warning', action: 'refresh' },
          { label: 'Backup', icon: 'bi-cloud-arrow-down', color: 'primary', action: 'export_data' },
          { label: 'Help', icon: 'bi-question-circle', color: 'info', action: 'help' }
        ];
      case '/info':
        return [
          { label: 'Contact Support', icon: 'bi-telephone', color: 'success', action: 'quick_add' },
          { label: 'Print Guide', icon: 'bi-printer', color: 'warning', action: 'print' },
          { label: 'Download Docs', icon: 'bi-download', color: 'primary', action: 'export_data' },
          { label: 'Refresh', icon: 'bi-arrow-clockwise', color: 'info', action: 'refresh' }
        ];
      default:
        return [
          { label: 'Quick Start', icon: 'bi-lightning', color: 'success', action: 'quick_add' },
          { label: 'Export Data', icon: 'bi-download', color: 'primary', action: 'export_data' },
          { label: 'Reports', icon: 'bi-graph-up', color: 'warning', action: 'reports' },
          { label: 'Help', icon: 'bi-question-circle', color: 'info', action: 'help' }
        ];
    }
  };

  const buttons = getButtonConfig();

  if (location.pathname === '/') {
    return null;
  }

  return (
    <div className="interactive-buttons-container mt-5 pt-4 border-top">
      <h6 className="text-center mb-4 text-muted fw-bold">
        <i className="bi bi-lightning-fill me-2 text-warning"></i>
        Quick Actions
        <i className="bi bi-lightning-fill ms-2 text-warning"></i>
      </h6>

      <div className="row justify-content-center g-3">
        {buttons.map((button, index) => (
          <div key={index} className="col-auto">
            <button
              className={`btn btn-${button.color} btn-lg d-flex align-items-center justify-content-center interactive-btn`}
              onClick={() => handleQuickAction(button.action)}
              style={{
                minWidth: '160px',
                height: '65px',
                borderRadius: '12px',
                border: 'none',
                fontWeight: '600',
                fontSize: '0.95rem',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 8px rgba(0,0,0,0.15)'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-3px) scale(1.02)';
                e.target.style.boxShadow = '0 8px 16px rgba(0,0,0,0.2)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0) scale(1)';
                e.target.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
              }}
            >
              <i className={`bi ${button.icon} me-2`} style={{ fontSize: '1.2rem' }}></i>
              {button.label}
            </button>
          </div>
        ))}
      </div>

      <div className="row justify-content-center mt-4 g-2">
        <div className="col-auto">
          <button
            className="btn btn-outline-primary btn-sm"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <i className="bi bi-arrow-up me-1"></i> Back to Top
          </button>
        </div>
        <div className="col-auto">
          <button
            className="btn btn-outline-secondary btn-sm"
            onClick={() => handleQuickAction('dashboard')}
          >
            <i className="bi bi-house me-1"></i> Go to Dashboard
          </button>
        </div>
        <div className="col-auto">
          <button
            className="btn btn-outline-dark btn-sm"
            onClick={() => handleQuickAction('print')}
          >
            <i className="bi bi-printer me-1"></i> Print Page
          </button>
        </div>
      </div>
    </div>
  );
};

// Enhanced Sidebar with Active Page Highlighting
const EnhancedSidebar = ({ isCollapsed, toggleSidebar }) => {
  const location = useLocation();

  return (
    <div
      className="bg-gradient text-white d-flex flex-column p-3 shadow"
      style={{
        width: "260px",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        minHeight: "100vh"
      }}
    >
      {/* Sidebar Header */}
      <div className="d-flex align-items-center justify-content-between mb-4 p-3 rounded"
        style={{ background: "rgba(255,255,255,0.1)" }}>
        <div className="d-flex align-items-center">
          <div className="bg-white rounded-circle d-flex align-items-center justify-content-center me-3"
            style={{ width: "40px", height: "40px" }}>
            <i className="bi bi-graph-up text-primary fs-5"></i>
          </div>
          {!isCollapsed && (
            <div>
              <h5 className="mb-0 text-white">FinancePro</h5>
              <small className="text-white-50">Management</small>
            </div>
          )}
        </div>
        <button
          className="btn btn-sm text-white"
          onClick={toggleSidebar}
          style={{ background: "rgba(255,255,255,0.2)" }}
        >
          <i className={`bi bi-chevron-${isCollapsed ? 'right' : 'left'}`}></i>
        </button>
      </div>

      {/* Navigation Menu */}
      <ul className="nav nav-pills flex-column mb-auto">
        {/* Dashboard */}
        <li className="nav-item mb-2">
          <NavLink
            end
            to="/"
            className={({ isActive }) =>
              `nav-link rounded-pill d-flex align-items-center ${isActive
                ? "active-page-highlight"
                : "text-white hover-nav"
              }`
            }
            style={{
              transition: "all 0.3s ease"
            }}
          >
            <i className="bi bi-speedometer2 me-3"></i>
            {!isCollapsed && "Dashboard"}
          </NavLink>
        </li>

        {/* Master Data Section */}
        <li className="nav-item mb-1">
          <div className="text-white-50 small px-3 mb-2" style={{ fontSize: "0.75rem" }}>
            {!isCollapsed && "MASTER DATA"}
          </div>
        </li>

        <li className="nav-item mb-2">
          <NavLink
            to="/categories"
            className={({ isActive }) =>
              `nav-link rounded-pill d-flex align-items-center ${isActive
                ? "active-page-highlight"
                : "text-white hover-nav"
              }`
            }
          >
            <i className="bi bi-tags me-3"></i>
            {!isCollapsed && "Categories"}
          </NavLink>
        </li>
        <li className="nav-item mb-2">
          <NavLink
            to="/heads"
            className={({ isActive }) =>
              `nav-link rounded-pill d-flex align-items-center ${isActive
                ? "active-page-highlight"
                : "text-white hover-nav"
              }`
            }
          >
            <i className="bi bi-diagram-3 me-3"></i>
            {!isCollapsed && "Heads"}
          </NavLink>
        </li>
        <li className="nav-item mb-2">
          <NavLink
            to="/ledgers"
            className={({ isActive }) =>
              `nav-link rounded-pill d-flex align-items-center ${isActive
                ? "active-page-highlight"
                : "text-white hover-nav"
              }`
            }
          >
            <i className="bi bi-wallet2 me-3"></i>
            {!isCollapsed && "Ledgers"}
          </NavLink>
        </li>

        {/* Additional Features */}
        <li className="nav-item mb-1 mt-3">
          <div className="text-white-50 small px-3 mb-2" style={{ fontSize: "0.75rem" }}>
            {!isCollapsed && "TRANSACTIONS"}
          </div>
        </li>

        <li className="nav-item mb-2">
          <NavLink
            to="/addition-entry"
            className={({ isActive }) =>
              `nav-link rounded-pill d-flex align-items-center ${isActive
                ? "active-page-highlight"
                : "text-white hover-nav"
              }`
            }
          >
            <i className="bi bi-plus-circle me-3"></i>
            {!isCollapsed && "Add Entry"}
          </NavLink>
        </li>
        <li className="nav-item mb-2">
          <NavLink
            to="/addition-list"
            className={({ isActive }) =>
              `nav-link rounded-pill d-flex align-items-center ${isActive
                ? "active-page-highlight"
                : "text-white hover-nav"
              }`
            }
          >
            <i className="bi bi-card-list me-3"></i>
            {!isCollapsed && "View Entries"}
          </NavLink>
        </li>

        {/* Other Links */}
        <li className="nav-item mb-2 mt-3">
          <NavLink
            to="/info"
            className={({ isActive }) =>
              `nav-link rounded-pill d-flex align-items-center ${isActive
                ? "active-page-highlight"
                : "text-white hover-nav"
              }`
            }
          >
            <i className="bi bi-info-circle me-3"></i>
            {!isCollapsed && "Information"}
          </NavLink>
        </li>

        <li className="nav-item mb-2">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `nav-link rounded-pill d-flex align-items-center ${isActive
                ? "active-page-highlight"
                : "text-white hover-nav"
              }`
            }
          >
            <i className="bi bi-gear me-3"></i>
            {!isCollapsed && "Settings"}
          </NavLink>
        </li>
      </ul>

      {/* Sidebar Footer */}
      <div className="mt-auto p-3 rounded" style={{ background: "rgba(255,255,255,0.1)" }}>
        {!isCollapsed && (
          <div className="d-flex align-items-center mb-3">
            <div className="bg-white rounded-circle d-flex align-items-center justify-content-center me-3"
              style={{ width: "35px", height: "35px" }}>
              <i className="bi bi-person text-primary"></i>
            </div>
            <div>
              <div className="text-white small fw-bold">Admin User</div>
              <div className="text-white-50" style={{ fontSize: "0.7rem" }}>Administrator</div>
            </div>
          </div>
        )}
        <div className="text-center text-white-50 small">
          <i className="bi bi-c-circle me-1"></i>
          {!isCollapsed && "2025 FinancePro System"}
        </div>
      </div>
    </div>
  );
};

// Enhanced Top Bar with Active Page Indicator
const EnhancedTopBar = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const location = useLocation();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    alert(`Searching for: ${searchTerm}`);
  };

  // Function to get current page name
  const getCurrentPageName = () => {
    const path = location.pathname;
    switch (path) {
      case '/': return 'Dashboard';
      case '/categories': return 'Categories Management';
      case '/heads': return 'Account Heads Management';
      case '/ledgers': return 'Ledgers Management';
      case '/addition-entry': return 'New Transaction Entry';
      case '/addition-list': return 'Transaction List';
      case '/settings': return 'System Settings';
      case '/info': return 'Information & Help';
      default: return 'Dashboard';
    }
  };

  return (
    <div
      className="text-white d-flex align-items-center justify-content-between px-4 shadow"
      style={{
        height: "70px",
        background: "linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%)",
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1050,
      }}
    >

      {/* Left Section with Logo */}
      <div className="d-flex align-items-center">
        {/* Logo - Updated Styling */}
        <div className="d-flex align-items-center me-1">
          <img
            src={pdLogo}
            alt="Pravas Digital Vision Logo"
            style={{
              width: "auto",
              height: "50px",
              maxWidth: "80px",
              borderRadius: "6px",
              objectFit: "contain",
              border: "2px solid white",
              padding: "2px",
              backgroundColor: "white"
            }}
          />
        </div>

        {/* Company Name */}
        <div className="fw-bold d-flex align-items-center fs-5">
          Pravas Digital Vision Finance Management
        </div>

        {/* Current Page */}
        <div className="ms-2 ps-2 border-start border-white border-2">
          <span className="fw-bold fs-6 text-white">
            {getCurrentPageName()}
          </span>
        </div>
      </div>

      {/* Center Section - Search */}
      <div className="d-flex align-items-center">
        <form
          onSubmit={handleSearch}
          className="d-flex align-items-center bg-white rounded-pill px-3"
          style={{ height: "45px", width: "400px", background: "rgba(255,255,255,0.95)!" }}
        >
          <i className="bi bi-search text-orange me-2"></i>
          <input
            type="text"
            className="form-control border-0 shadow-none p-0 bg-transparent"
            placeholder="Search transactions, accounts, reports..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ fontSize: "0.9rem" }}
          />
          <button type="submit" className="btn btn-link p-0 text-orange">
            <i className="bi bi-arrow-right"></i>
          </button>
        </form>
      </div>

      {/* Right Section */}
      <div className="d-flex align-items-center gap-4">
        {/* Time */}
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-clock"></i>
          <span className="fw-semibold">{currentTime.toLocaleTimeString()}</span>
        </div>

        {/* Notifications */}
        <div className="position-relative">
          <i className="bi bi-bell fs-5"></i>
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-warning">
            100
          </span>
        </div>

        {/* User Profile */}
        <div className="d-flex align-items-center gap-2">
          <div className="bg-white rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: "40px", height: "40px" }}>
            <i className="bi bi-person text-orange"></i>
          </div>
          <div>
            <div className="fw-semibold">Admin User</div>
            <div className="small text-white-50">Online</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="d-flex gap-2">
          <button className="btn btn-sm text-white" style={{ background: "rgba(255,255,255,0.2)" }}>
            <i className="bi bi-gear"> </i>
          </button>
          <button className="btn btn-sm text-white" style={{ background: "rgba(255,255,255,0.2)" }}>
            <i className="bi bi-question-circle"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

// Main App Component
export default function App() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  return (
    <BrowserRouter>
      {/* Enhanced Top Bar */}
      <EnhancedTopBar />

      {/* Layout */}
      <div className="d-flex" style={{ minHeight: "100vh", paddingTop: "70px" }}>
        {/* Enhanced Sidebar */}
        <EnhancedSidebar
          isCollapsed={isSidebarCollapsed}
          toggleSidebar={toggleSidebar}
        />

        {/* Main Content */}
        <div className="flex-grow-1 p-4 bg-light">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/heads" element={<Heads />} />
            <Route path="/ledgers" element={<Ledgers />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/info" element={<Info />} />
            <Route path="/addition-entry" element={<AdditionEntry />} />
            <Route path="/addition-list" element={<AdditionList />} />
          </Routes>

          {/* Interactive Buttons */}
          <InteractiveButtons />
        </div>
      </div>
    </BrowserRouter>
  );
}