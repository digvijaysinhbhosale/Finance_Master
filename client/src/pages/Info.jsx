import React from "react";

export default function Info() {
  return (
    <div className="container">
      <h2 className="text-primary mb-3">
        <i className="bi bi-info-circle me-2"></i> For More Information
      </h2>
      <p className="lead">
        This section provides documentation, help guides, and system details.
      </p>

      <ul>
        <li>📘 How to use the Finance Master System</li>
        <li>📄 User Manual and FAQs</li>
        <li>📞 Support Contacts [PDVS +91 9685743210]</li>
      </ul>
    </div>
  );
}
