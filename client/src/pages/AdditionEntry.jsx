import React, { useState } from "react";
import { Button, Form } from "react-bootstrap";

export default function AdditionEntry() {
  const [formData, setFormData] = useState({
    entryName: '',
    description: ''
  });

  const [isSaved, setIsSaved] = useState(false);  // To track if the form has been saved

  const handleSave = () => {
    // Check if the form is already saved
    if (isSaved) {
      alert("You have already saved this entry.");
      window.location.reload();  // Reload the page after the alert
    } else {
      alert("Entry saved successfully!");
      setIsSaved(true); // Mark the form as saved
      window.location.reload();  // Reload the page after the alert
    }
  };

  const handleReset = () => {
    setFormData({
      entryName: '',
      description: ''
    });
    setIsSaved(false); // Reset the saved state
  };

  return (
    <div className="card shadow-sm p-4">
      <h4 className="text-primary mb-4">
        <i className="bi bi-pencil-square me-2"></i> Addition Entry
      </h4>

      <Form>
        <Form.Group className="mb-3">
          <Form.Label>Entry Name</Form.Label>
          <Form.Control
            type="text"
            placeholder="Enter entry name"
            value={formData.entryName}
            onChange={(e) => setFormData({ ...formData, entryName: e.target.value })}
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Description</Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            placeholder="Enter description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </Form.Group>

        <div className="d-flex gap-2">
          <Button variant="primary" onClick={handleSave}>
            <i className="bi bi-save me-1"></i> Save
          </Button>
          <Button variant="secondary" type="reset" onClick={handleReset}>
            <i className="bi bi-arrow-counterclockwise me-1"></i> Reset
          </Button>
        </div>
      </Form>
    </div>
  );
}
