import React from "react";
import { Card, Row, Col } from "react-bootstrap";
import { useNavigate } from "react-router-dom";

export default function MasterData() {
  const navigate = useNavigate();

  return (
    <div className="container-fluid">
      <h2 className="mb-4 text-primary">
        <i className="bi bi-folder2-open me-2"></i> Master Data
      </h2>
      <p className="text-muted mb-4">
        Manage and view all foundational data for your finance system.
      </p>

      <Row className="g-4">
        <Col md={4}>
          <Card
            className="shadow-sm text-center border-0 bg-info text-white"
            role="button"
            onClick={() => navigate("/categories")}
          >
            <Card.Body>
              <i className="bi bi-tags-fill fs-2 mb-2"></i>
              <h5>Categories</h5>
              <p className="small">View and manage all categories</p>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card
            className="shadow-sm text-center border-0 bg-success text-white"
            role="button"
            onClick={() => navigate("/heads")}
          >
            <Card.Body>
              <i className="bi bi-diagram-3 fs-2 mb-2"></i>
              <h5>Heads</h5>
              <p className="small">Manage head-level accounts</p>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card
            className="shadow-sm text-center border-0 bg-warning text-dark"
            role="button"
            onClick={() => navigate("/ledgers")}
          >
            <Card.Body>
              <i className="bi bi-wallet2 fs-2 mb-2"></i>
              <h5>Ledgers</h5>
              <p className="small">Manage all ledger entries</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
