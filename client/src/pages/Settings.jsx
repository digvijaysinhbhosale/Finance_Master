import React, { useState, useEffect } from "react";
import { Form, Button } from "react-bootstrap";

export default function Settings() {
  // Initialize state with a theme. Default is "light".
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");

  // Effect to apply theme on component mount
  useEffect(() => {
    // Apply the theme to the body
    document.body.classList.remove("light", "dark");
    document.body.classList.add(theme);
    // Save theme to localStorage to persist across reloads
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Handle theme change
  const handleThemeChange = (e) => {
    setTheme(e.target.value); // Set theme based on selection
  };

  return (
    <div className="container">
      <h2 className="text-primary mb-3">
        <i className="bi bi-gear me-2"></i> Settings
      </h2>
      <p className="text-muted">Manage your application preferences below.</p>

      <Form style={{ maxWidth: "500px" }}>
        <Form.Group className="mb-3">
          <Form.Label>Theme</Form.Label>
          <Form.Select value={theme} onChange={handleThemeChange}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Form.Select>
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Notification Settings</Form.Label>
          <Form.Check type="switch" label="Email Alerts" />
          <Form.Check type="switch" label="Popup Notifications" />
        </Form.Group>

        <Button variant="primary">Save Changes</Button>
      </Form>
    </div>
  );
}
