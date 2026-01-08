import React, { useEffect, useState } from "react";
import API from "../api";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts";
import { 
  Card, 
  Spinner, 
  Row, 
  Col, 
  Button, 
  Form, 
  Badge,
  Dropdown,
  ProgressBar,
  Alert
} from "react-bootstrap";
import { 
  FiRefreshCw, 
  FiDownload, 
  FiFilter, 
  FiEye, 
  FiEyeOff,
  FiTrendingUp,
  FiUsers,
  FiDollarSign,
  FiPieChart
} from "react-icons/fi";
import "./Dashboard.css";

export default function Dashboard() {
  const [counts, setCounts] = useState({
    categories: 0,
    heads: 0,
    ledgers: 0,
    activeHeads: 0,
    inactiveHeads: 0,
  });
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [timeRange, setTimeRange] = useState("all");
  const [chartType, setChartType] = useState("bar");
  const [showCharts, setShowCharts] = useState(true);
  const [recentActivity, setRecentActivity] = useState([]);
  const [stats, setStats] = useState({
    growthRate: 0,
    completion: 0,
    avgLedgersPerHead: 0,
  });

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [catRes, headRes, ledRes] = await Promise.all([
        API.get("/cats"),
        API.get("/cahs"),
        API.get("/cals"),
      ]);

      const heads = headRes.data;
      const activeHeads = heads.filter(h => h.cah_active === 1).length;
      const inactiveHeads = heads.filter(h => h.cah_active === 0).length;

      // Calculate additional stats
      const growthRate = calculateGrowthRate(heads.length, catRes.data.length);
      const completion = calculateCompletion(heads.length, ledRes.data.length);
      const avgLedgersPerHead = heads.length > 0 ? (ledRes.data.length / heads.length).toFixed(1) : 0;

      setCounts({
        categories: catRes.data.length,
        heads: heads.length,
        ledgers: ledRes.data.length,
        activeHeads,
        inactiveHeads,
      });

      setStats({
        growthRate,
        completion,
        avgLedgersPerHead,
      });

      setRecentActivity(generateRecentActivity(heads, ledRes.data));
      setLastUpdated(new Date());

    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const calculateGrowthRate = (heads, categories) => {
    if (categories === 0) return 0;
    return Math.round((heads / categories) * 100);
  };

  const calculateCompletion = (heads, ledgers) => {
    if (heads === 0) return 0;
    const targetLedgers = heads * 3; // Assuming 3 ledgers per head as target
    return Math.min(Math.round((ledgers / targetLedgers) * 100), 100);
  };

  const generateRecentActivity = (heads, ledgers) => {
    const activities = [];
    
    // Add recent heads
    const recentHeads = heads
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 3)
      .map(head => ({
        type: 'head',
        name: head.cah_name,
        code: head.cah_code,
        status: head.cah_active ? 'active' : 'inactive',
        time: 'Recently'
      }));

    // Add recent ledgers
    const recentLedgers = ledgers
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 3)
      .map(ledger => ({
        type: 'ledger',
        name: ledger.cal_name,
        code: ledger.cal_code,
        status: ledger.cal_active ? 'active' : 'inactive',
        time: 'Recently'
      }));

    return [...recentHeads, ...recentLedgers].slice(0, 5);
  };

  const handleRefresh = () => {
    fetchDashboardData();
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(counts, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dashboard-data-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // ✅ Prepare chart data
  const chartData = [
    { name: "Categories", value: counts.categories, count: counts.categories },
    { name: "Heads", value: counts.heads, count: counts.heads },
    { name: "Ledgers", value: counts.ledgers, count: counts.ledgers },
  ];

  const statusData = [
    { name: "Active Heads", value: counts.activeHeads },
    { name: "Inactive Heads", value: counts.inactiveHeads },
  ];

  const trendData = [
    { month: "Jan", heads: 45, ledgers: 120 },
    { month: "Feb", heads: 52, ledgers: 145 },
    { month: "Mar", heads: 48, ledgers: 138 },
    { month: "Apr", heads: 65, ledgers: 178 },
    { month: "May", heads: counts.heads, ledgers: counts.ledgers },
  ];

  const COLORS = ["#0d6efd", "#6610f2", "#198754", "#fd7e14", "#6f42c1"];
  const STATUS_COLORS = ["#198754", "#dc3545"];

  if (loading) {
    return (
      <div className="text-center mt-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2">Loading Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container mt-4 dashboard">
      {/* Header Section */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="mb-1"><b>📊 Finance Analytics Dashboard</b></h2>
          <p className="text-muted mb-0">
            Real-time overview of your financial data
            {lastUpdated && (
              <small className="ms-2">
                Last updated: {lastUpdated.toLocaleTimeString()}
              </small>
            )}
          </p>
        </div>
        <div className="d-flex gap-2">
          <Button
            variant="outline-primary"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            <FiRefreshCw className={loading ? "spinning" : ""} />
            <span className="ms-1">Refresh</span>
          </Button>
          <Dropdown>
            <Dropdown.Toggle variant="outline-secondary" size="sm" id="time-range-dropdown">
              <FiFilter />
              <span className="ms-1">Time Range</span>
            </Dropdown.Toggle>
            <Dropdown.Menu>
              <Dropdown.Item onClick={() => setTimeRange("today")}>Today</Dropdown.Item>
              <Dropdown.Item onClick={() => setTimeRange("week")}>This Week</Dropdown.Item>
              <Dropdown.Item onClick={() => setTimeRange("month")}>This Month</Dropdown.Item>
              <Dropdown.Item onClick={() => setTimeRange("all")}>All Time</Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
          <Button variant="outline-success" size="sm" onClick={handleExportData}>
            <FiDownload />
            <span className="ms-1">Export</span>
          </Button>
          <Button
            variant="outline-info"
            size="sm"
            onClick={() => setShowCharts(!showCharts)}
          >
            {showCharts ? <FiEyeOff /> : <FiEye />}
            <span className="ms-1">{showCharts ? "Hide" : "Show"} Charts</span>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <Row className="mb-4">
        <Col xl={3} md={6} className="mb-3">
          <Card className="stat-card h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h5 className="card-title text-muted mb-1"><b>Total Categories</b></h5>
                  <h3 className="text-primary mb-0">{counts.categories}</h3>
                  <small className="text-muted">Foundation of structure</small>
                  {/* <div className="d-flex gap-2 mt-1">
                    <Badge bg="success">Active: {counts.activecategories}</Badge>
                    <Badge bg="danger">Inactive: {counts.inactivecategories}</Badge>
                  </div> */}
                </div>
                <div className="icon-wrapper bg-primary">
                  <FiPieChart className="text-white" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xl={3} md={6} className="mb-3">
          <Card className="stat-card h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h5 className="card-title text-muted mb-1"><b>Account Heads</b></h5>
                  <h3 className="text-info mb-0">{counts.heads}</h3>
                  <div className="d-flex gap-2 mt-1">
                    <Badge bg="success">Active: {counts.activeHeads}</Badge>
                    <Badge bg="danger">Inactive: {counts.inactiveHeads}</Badge>
                  </div>
                </div>
                <div className="icon-wrapper bg-info">
                  <FiUsers className="text-white" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xl={3} md={6} className="mb-3">
          <Card className="stat-card h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h5 className="card-title text-muted mb-1"><b>Ledgers</b></h5>
                  <h3 className="text-success mb-0">{counts.ledgers}</h3>
                  <small className="text-muted">
                    Avg: {stats.avgLedgersPerHead} per head
                  </small>
                </div>
                <div className="icon-wrapper bg-success">
                  <FiDollarSign className="text-white" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xl={3} md={6} className="mb-3">
          <Card className="stat-card h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h5 className="card-title text-muted mb-1"><b>Growth Rate</b></h5>
                  <h3 className="text-warning mb-0">{stats.growthRate}%</h3>
                  <ProgressBar 
                    now={stats.growthRate} 
                    variant={stats.growthRate > 70 ? "success" : stats.growthRate > 40 ? "warning" : "danger"}
                    className="mt-1"
                  />
                </div>
                <div className="icon-wrapper bg-warning">
                  <FiTrendingUp className="text-white" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Completion Alert */}
      <Alert variant={stats.completion >= 80 ? "success" : stats.completion >= 50 ? "warning" : "danger"} className="mb-4">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <strong>Data Completion: {stats.completion}%</strong>
            <div className="small">
              Target: 3 ledgers per account head ({counts.heads * 3} expected)
            </div>
          </div>
          <ProgressBar 
            now={stats.completion} 
            style={{ width: '200px' }}
            variant={stats.completion >= 80 ? "success" : stats.completion >= 50 ? "warning" : "danger"}
          />
        </div>
      </Alert>

      {showCharts && (
        <>
          {/* Chart Type Selector */}
          <Row className="mb-3">
            <Col>
              <Form.Group>
                <Form.Label>Chart Type:</Form.Label>
                <div>
                  {["bar", "line", "area"].map(type => (
                    <Form.Check
                      key={type}
                      inline
                      type="radio"
                      name="chartType"
                      label={type.charAt(0).toUpperCase() + type.slice(1)}
                      checked={chartType === type}
                      onChange={() => setChartType(type)}
                    />
                  ))}
                </div>
              </Form.Group>
            </Col>
          </Row>

          {/* Charts Section */}
          <Row className="mb-4">
            <Col xl={8} lg={7} className="mb-4">
              <Card className="chart-card h-100">
                <Card.Body>
                  <h5 className="card-title">📈 Data Overview</h5>
                  <ResponsiveContainer width="100%" height={300}>
                    {chartType === "bar" && (
                      <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="count" name="Count">
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    )}
                    {chartType === "line" && (
                      <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="count" stroke="#0d6efd" strokeWidth={2} />
                      </LineChart>
                    )}
                    {chartType === "area" && (
                      <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Area type="monotone" dataKey="count" stroke="#0d6efd" fill="#0d6efd" fillOpacity={0.3} />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                </Card.Body>
              </Card>
            </Col>

            <Col xl={4} lg={5} className="mb-4">
              <Card className="chart-card h-100">
                <Card.Body>
                  <h5 className="card-title">🥧 Status Distribution</h5>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="value"
                        label={({ name, value, percent }) => 
                          `${name}: ${value} (${(percent * 100).toFixed(0)}%)`
                        }
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Additional Charts */}
          <Row>
            <Col lg={6} className="mb-4">
              <Card className="chart-card h-100">
                <Card.Body>
                  <h5 className="card-title">📊 Trend Analysis</h5>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="heads" stroke="#6610f2" strokeWidth={2} name="Heads" />
                      <Line type="monotone" dataKey="ledgers" stroke="#198754" strokeWidth={2} name="Ledgers" />
                    </LineChart>
                  </ResponsiveContainer>
                </Card.Body>
              </Card>
            </Col>

            <Col lg={6} className="mb-4">
              <Card className="chart-card h-100">
                <Card.Body>
                  <h5 className="card-title">🎯 Recent Activity</h5>
                  <div className="activity-list">
                    {recentActivity.length > 0 ? (
                      recentActivity.map((activity, index) => (
                        <div key={index} className="activity-item d-flex align-items-center p-2 border-bottom">
                          <div className={`activity-icon me-3 ${
                            activity.type === 'head' ? 'bg-primary' : 'bg-success'
                          }`}>
                            {activity.type === 'head' ? 'H' : 'L'}
                          </div>
                          <div className="flex-grow-1">
                            <div className="fw-semibold">{activity.name}</div>
                            <small className="text-muted">{activity.code} • {activity.time}</small>
                          </div>
                          <Badge bg={activity.status === 'active' ? 'success' : 'secondary'}>
                            {activity.status}
                          </Badge>
                        </div>
                      ))
                    ) : (
                      <div className="text-center text-muted py-4">
                        No recent activity
                      </div>
                    )}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </>
      )}

      {/* Quick Actions */}
      <Card className="mt-4">
        <Card.Body>
          <h5 className="card-title">⚡ Quick Actions</h5>
          <Row>
            <Col md={3} className="text-center mb-3">
              <Button variant="outline-primary" className="w-100" onClick={() => window.location.href = '/categories'}>
                Manage Categories
              </Button>
            </Col>
            <Col md={3} className="text-center mb-3">
              <Button variant="outline-info" className="w-100" onClick={() => window.location.href = '/heads'}>
                Manage Heads
              </Button>
            </Col>
            <Col md={3} className="text-center mb-3">
              <Button variant="outline-success" className="w-100" onClick={() => window.location.href = '/ledgers'}>
                Manage Ledgers
              </Button>
            </Col>
            <Col md={3} className="text-center mb-3">
              <Button variant="outline-warning" className="w-100" onClick={handleRefresh}>
                Refresh Data
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>
    </div>
  );
}







// import React, { useEffect, useState } from "react";
// import API from "../api";
// import {
//   BarChart,
//   Bar,
//   PieChart,
//   Pie,
//   Cell,
//   XAxis,
//   YAxis,
//   Tooltip,
//   Legend,
//   ResponsiveContainer,
//   LineChart,
//   Line,
//   AreaChart,
//   Area,
// } from "recharts";
// import { 
//   Card, 
//   Spinner, 
//   Row, 
//   Col, 
//   Button, 
//   Form, 
//   Badge,
//   Dropdown,
//   ProgressBar,
//   Alert
// } from "react-bootstrap";
// import { 
//   FiRefreshCw, 
//   FiDownload, 
//   FiFilter, 
//   FiEye, 
//   FiEyeOff,
//   FiTrendingUp,
//   FiUsers,
//   FiDollarSign,
//   FiPieChart
// } from "react-icons/fi";
// import "./Dashboard.css";

// export default function Dashboard() {
//   const [counts, setCounts] = useState({
//     categories: 0,
//     heads: 0,
//     ledgers: 0,
//     activeHeads: 0,
//     inactiveHeads: 0,
//   });
//   const [loading, setLoading] = useState(true);
//   const [lastUpdated, setLastUpdated] = useState(null);
//   const [timeRange, setTimeRange] = useState("all");
//   const [chartType, setChartType] = useState("bar");
//   const [showCharts, setShowCharts] = useState(true);
//   const [recentActivity, setRecentActivity] = useState([]);
//   const [stats, setStats] = useState({
//     growthRate: 0,
//     completion: 0,
//     avgLedgersPerHead: 0,
//   });

//   useEffect(() => {
//     fetchDashboardData();
//   }, [timeRange]);

//   const fetchDashboardData = async () => {
//     try {
//       setLoading(true);
//       const [catRes, headRes, ledRes] = await Promise.all([
//         API.get("/cats"),
//         API.get("/cahs"),
//         API.get("/cals"),
//       ]);

//       const heads = headRes.data;
//       const activeHeads = heads.filter(h => h.cah_active === 1).length;
//       const inactiveHeads = heads.filter(h => h.cah_active === 0).length;

//       // Calculate additional stats
//       const growthRate = calculateGrowthRate(heads.length, catRes.data.length);
//       const completion = calculateCompletion(heads.length, ledRes.data.length);
//       const avgLedgersPerHead = heads.length > 0 ? (ledRes.data.length / heads.length).toFixed(1) : 0;

//       setCounts({
//         categories: catRes.data.length,
//         heads: heads.length,
//         ledgers: ledRes.data.length,
//         activeHeads,
//         inactiveHeads,
//       });

//       setStats({
//         growthRate,
//         completion,
//         avgLedgersPerHead,
//       });

//       setRecentActivity(generateRecentActivity(heads, ledRes.data));
//       setLastUpdated(new Date());

//     } catch (err) {
//       console.error("Error fetching dashboard data:", err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const calculateGrowthRate = (heads, categories) => {
//     if (categories === 0) return 0;
//     return Math.round((heads / categories) * 100);
//   };

//   const calculateCompletion = (heads, ledgers) => {
//     if (heads === 0) return 0;
//     const targetLedgers = heads * 3; // Assuming 3 ledgers per head as target
//     return Math.min(Math.round((ledgers / targetLedgers) * 100), 100);
//   };

//   const generateRecentActivity = (heads, ledgers) => {
//     const activities = [];
    
//     // Add recent heads
//     const recentHeads = heads
//       .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
//       .slice(0, 3)
//       .map(head => ({
//         type: 'head',
//         name: head.cah_name,
//         code: head.cah_code,
//         status: head.cah_active ? 'active' : 'inactive',
//         time: 'Recently'
//       }));

//     // Add recent ledgers
//     const recentLedgers = ledgers
//       .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
//       .slice(0, 3)
//       .map(ledger => ({
//         type: 'ledger',
//         name: ledger.cal_name,
//         code: ledger.cal_code,
//         status: ledger.cal_active ? 'active' : 'inactive',
//         time: 'Recently'
//       }));

//     return [...recentHeads, ...recentLedgers].slice(0, 5);
//   };

//   const handleRefresh = () => {
//     fetchDashboardData();
//   };

//   const handleExportData = () => {
//     const dataStr = JSON.stringify(counts, null, 2);
//     const dataBlob = new Blob([dataStr], { type: 'application/json' });
//     const url = URL.createObjectURL(dataBlob);
//     const link = document.createElement('a');
//     link.href = url;
//     link.download = `dashboard-data-${new Date().toISOString().split('T')[0]}.json`;
//     link.click();
//     URL.revokeObjectURL(url);
//   };

//   // ✅ Prepare chart data
//   const chartData = [
//     { name: "Categories", value: counts.categories, count: counts.categories },
//     { name: "Heads", value: counts.heads, count: counts.heads },
//     { name: "Ledgers", value: counts.ledgers, count: counts.ledgers },
//   ];

//   const statusData = [
//     { name: "Active Heads", value: counts.activeHeads },
//     { name: "Inactive Heads", value: counts.inactiveHeads },
//   ];

//   const trendData = [
//     { month: "Jan", heads: 45, ledgers: 120 },
//     { month: "Feb", heads: 52, ledgers: 145 },
//     { month: "Mar", heads: 48, ledgers: 138 },
//     { month: "Apr", heads: 65, ledgers: 178 },
//     { month: "May", heads: counts.heads, ledgers: counts.ledgers },
//   ];

//   const COLORS = ["#0d6efd", "#6610f2", "#198754", "#fd7e14", "#6f42c1"];
//   const STATUS_COLORS = ["#198754", "#dc3545"];

//   // Custom tooltip component for better styling
//   const CustomTooltip = ({ active, payload, label }) => {
//     if (active && payload && payload.length) {
//       return (
//         <div className="custom-tooltip">
//           <p className="tooltip-label">{label}</p>
//           {payload.map((entry, index) => (
//             <p key={index} className="tooltip-item" style={{ color: entry.color }}>
//               {entry.name}: {entry.value}
//             </p>
//           ))}
//         </div>
//       );
//     }
//     return null;
//   };

//   if (loading) {
//     return (
//       <div className="text-center mt-5">
//         <Spinner animation="border" variant="primary" />
//         <p className="mt-2">Loading Dashboard...</p>
//       </div>
//     );
//   }

//   return (
//     <div className="container mt-4 dashboard">
//       {/* Header Section */}
//       <div className="d-flex justify-content-between align-items-center mb-4">
//         <div>
//           <h2 className="mb-1"><b>📊 Finance Analytics Dashboard</b></h2>
//           <p className="text-muted mb-0">
//             Real-time overview of your financial data
//             {lastUpdated && (
//               <small className="ms-2">
//                 Last updated: {lastUpdated.toLocaleTimeString()}
//               </small>
//             )}
//           </p>
//         </div>
//         <div className="d-flex gap-2">
//           <Button
//             variant="outline-primary"
//             size="sm"
//             onClick={handleRefresh}
//             disabled={loading}
//           >
//             <FiRefreshCw className={loading ? "spinning" : ""} />
//             <span className="ms-1">Refresh</span>
//           </Button>
//           <Dropdown>
//             <Dropdown.Toggle variant="outline-secondary" size="sm" id="time-range-dropdown">
//               <FiFilter />
//               <span className="ms-1">Time Range</span>
//             </Dropdown.Toggle>
//             <Dropdown.Menu>
//               <Dropdown.Item onClick={() => setTimeRange("today")}>Today</Dropdown.Item>
//               <Dropdown.Item onClick={() => setTimeRange("week")}>This Week</Dropdown.Item>
//               <Dropdown.Item onClick={() => setTimeRange("month")}>This Month</Dropdown.Item>
//               <Dropdown.Item onClick={() => setTimeRange("all")}>All Time</Dropdown.Item>
//             </Dropdown.Menu>
//           </Dropdown>
//           <Button variant="outline-success" size="sm" onClick={handleExportData}>
//             <FiDownload />
//             <span className="ms-1">Export</span>
//           </Button>
//           <Button
//             variant="outline-info"
//             size="sm"
//             onClick={() => setShowCharts(!showCharts)}
//           >
//             {showCharts ? <FiEyeOff /> : <FiEye />}
//             <span className="ms-1">{showCharts ? "Hide" : "Show"} Charts</span>
//           </Button>
//         </div>
//       </div>

//       {/* Stats Cards */}
//       <Row className="mb-4">
//         <Col xl={3} md={6} className="mb-3">
//           <Card className="stat-card h-100">
//             <Card.Body>
//               <div className="d-flex justify-content-between align-items-center">
//                 <div>
//                   <h5 className="card-title text-muted mb-1"><b>Total Categories</b></h5>
//                   <h3 className="text-primary mb-0">{counts.categories}</h3>
//                   <small className="text-muted">Foundation of structure</small>
//                 </div>
//                 <div className="icon-wrapper bg-primary">
//                   <FiPieChart className="text-white" />
//                 </div>
//               </div>
//             </Card.Body>
//           </Card>
//         </Col>
//         <Col xl={3} md={6} className="mb-3">
//           <Card className="stat-card h-100">
//             <Card.Body>
//               <div className="d-flex justify-content-between align-items-center">
//                 <div>
//                   <h5 className="card-title text-muted mb-1"><b>Account Heads</b></h5>
//                   <h3 className="text-info mb-0">{counts.heads}</h3>
//                   <div className="d-flex gap-2 mt-1">
//                     <Badge bg="success">Active: {counts.activeHeads}</Badge>
//                     <Badge bg="secondary">Inactive: {counts.inactiveHeads}</Badge>
//                   </div>
//                 </div>
//                 <div className="icon-wrapper bg-info">
//                   <FiUsers className="text-white" />
//                 </div>
//               </div>
//             </Card.Body>
//           </Card>
//         </Col>
//         <Col xl={3} md={6} className="mb-3">
//           <Card className="stat-card h-100">
//             <Card.Body>
//               <div className="d-flex justify-content-between align-items-center">
//                 <div>
//                   <h5 className="card-title text-muted mb-1"><b>Ledgers</b></h5>
//                   <h3 className="text-success mb-0">{counts.ledgers}</h3>
//                   <small className="text-muted">
//                     Avg: {stats.avgLedgersPerHead} per head
//                   </small>
//                 </div>
//                 <div className="icon-wrapper bg-success">
//                   <FiDollarSign className="text-white" />
//                 </div>
//               </div>
//             </Card.Body>
//           </Card>
//         </Col>
//         <Col xl={3} md={6} className="mb-3">
//           <Card className="stat-card h-100">
//             <Card.Body>
//               <div className="d-flex justify-content-between align-items-center">
//                 <div>
//                   <h5 className="card-title text-muted mb-1"><b>Growth Rate</b></h5>
//                   <h3 className="text-warning mb-0">{stats.growthRate}%</h3>
//                   <ProgressBar 
//                     now={stats.growthRate} 
//                     variant={stats.growthRate > 70 ? "success" : stats.growthRate > 40 ? "warning" : "danger"}
//                     className="mt-1"
//                   />
//                 </div>
//                 <div className="icon-wrapper bg-warning">
//                   <FiTrendingUp className="text-white" />
//                 </div>
//               </div>
//             </Card.Body>
//           </Card>
//         </Col>
//       </Row>

//       {/* Completion Alert */}
//       <Alert variant={stats.completion >= 80 ? "success" : stats.completion >= 50 ? "warning" : "danger"} className="mb-4">
//         <div className="d-flex justify-content-between align-items-center">
//           <div>
//             <strong>Data Completion: {stats.completion}%</strong>
//             <div className="small">
//               Target: 3 ledgers per account head ({counts.heads * 3} expected)
//             </div>
//           </div>
//           <ProgressBar 
//             now={stats.completion} 
//             style={{ width: '200px' }}
//             variant={stats.completion >= 80 ? "success" : stats.completion >= 50 ? "warning" : "danger"}
//           />
//         </div>
//       </Alert>

//       {showCharts && (
//         <>
//           {/* Chart Type Selector */}
//           <Row className="mb-3">
//             <Col>
//               <Form.Group>
//                 <Form.Label>Chart Type:</Form.Label>
//                 <div>
//                   {["bar", "line", "area"].map(type => (
//                     <Form.Check
//                       key={type}
//                       inline
//                       type="radio"
//                       name="chartType"
//                       label={type.charAt(0).toUpperCase() + type.slice(1)}
//                       checked={chartType === type}
//                       onChange={() => setChartType(type)}
//                     />
//                   ))}
//                 </div>
//               </Form.Group>
//             </Col>
//           </Row>

//           {/* Charts Section */}
//           <Row className="mb-4">
//             <Col xl={8} lg={7} className="mb-4">
//               <Card className="chart-card h-100">
//                 <Card.Body>
//                   <h5 className="card-title">📈 Data Overview</h5>
//                   <div className="chart-container">
//                     <ResponsiveContainer width="100%" height={300}>
//                       {chartType === "bar" && (
//                         <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
//                           <XAxis dataKey="name" />
//                           <YAxis />
//                           <Tooltip content={<CustomTooltip />} />
//                           <Legend />
//                           <Bar dataKey="count" name="Count">
//                             {chartData.map((entry, index) => (
//                               <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
//                             ))}
//                           </Bar>
//                         </BarChart>
//                       )}
//                       {chartType === "line" && (
//                         <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
//                           <XAxis dataKey="name" />
//                           <YAxis />
//                           <Tooltip content={<CustomTooltip />} />
//                           <Legend />
//                           <Line type="monotone" dataKey="count" stroke="#0d6efd" strokeWidth={2} />
//                         </LineChart>
//                       )}
//                       {chartType === "area" && (
//                         <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
//                           <XAxis dataKey="name" />
//                           <YAxis />
//                           <Tooltip content={<CustomTooltip />} />
//                           <Legend />
//                           <Area type="monotone" dataKey="count" stroke="#0d6efd" fill="#0d6efd" fillOpacity={0.3} />
//                         </AreaChart>
//                       )}
//                     </ResponsiveContainer>
//                   </div>
//                 </Card.Body>
//               </Card>
//             </Col>

//             <Col xl={4} lg={5} className="mb-4">
//               <Card className="chart-card h-100">
//                 <Card.Body>
//                   <h5 className="card-title">🥧 Status Distribution</h5>
//                   <div className="chart-container">
//                     <ResponsiveContainer width="100%" height={300}>
//                       <PieChart>
//                         <Pie
//                           data={statusData}
//                           cx="50%"
//                           cy="50%"
//                           outerRadius={100}
//                           dataKey="value"
//                           label={({ name, value, percent }) => 
//                             `${name}: ${value} (${(percent * 100).toFixed(0)}%)`
//                           }
//                         >
//                           {statusData.map((entry, index) => (
//                             <Cell key={`cell-${index}`} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
//                           ))}
//                         </Pie>
//                         <Tooltip content={<CustomTooltip />} />
//                       </PieChart>
//                     </ResponsiveContainer>
//                   </div>
//                 </Card.Body>
//               </Card>
//             </Col>
//           </Row>

//           {/* Additional Charts */}
//           <Row>
//             <Col lg={6} className="mb-4">
//               <Card className="chart-card h-100">
//                 <Card.Body>
//                   <h5 className="card-title">📊 Trend Analysis</h5>
//                   <div className="chart-container">
//                     <ResponsiveContainer width="100%" height={250}>
//                       <LineChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
//                         <XAxis dataKey="month" />
//                         <YAxis />
//                         <Tooltip content={<CustomTooltip />} />
//                         <Legend />
//                         <Line type="monotone" dataKey="heads" stroke="#6610f2" strokeWidth={2} name="Heads" />
//                         <Line type="monotone" dataKey="ledgers" stroke="#198754" strokeWidth={2} name="Ledgers" />
//                       </LineChart>
//                     </ResponsiveContainer>
//                   </div>
//                 </Card.Body>
//               </Card>
//             </Col>

//             <Col lg={6} className="mb-4">
//               <Card className="chart-card h-100">
//                 <Card.Body>
//                   <h5 className="card-title">🎯 Recent Activity</h5>
//                   <div className="activity-list">
//                     {recentActivity.length > 0 ? (
//                       recentActivity.map((activity, index) => (
//                         <div key={index} className="activity-item d-flex align-items-center p-2 border-bottom">
//                           <div className={`activity-icon me-3 ${
//                             activity.type === 'head' ? 'bg-primary' : 'bg-success'
//                           }`}>
//                             {activity.type === 'head' ? 'H' : 'L'}
//                           </div>
//                           <div className="flex-grow-1">
//                             <div className="fw-semibold">{activity.name}</div>
//                             <small className="text-muted">{activity.code} • {activity.time}</small>
//                           </div>
//                           <Badge bg={activity.status === 'active' ? 'success' : 'secondary'}>
//                             {activity.status}
//                           </Badge>
//                         </div>
//                       ))
//                     ) : (
//                       <div className="text-center text-muted py-4">
//                         No recent activity
//                       </div>
//                     )}
//                   </div>
//                 </Card.Body>
//               </Card>
//             </Col>
//           </Row>
//         </>
//       )}

//       {/* Quick Actions */}
//       <Card className="mt-4">
//         <Card.Body>
//           <h5 className="card-title">⚡ Quick Actions</h5>
//           <Row>
//             <Col md={3} className="text-center mb-3">
//               <Button variant="outline-primary" className="w-100" onClick={() => window.location.href = '/categories'}>
//                 Manage Categories
//               </Button>
//             </Col>
//             <Col md={3} className="text-center mb-3">
//               <Button variant="outline-info" className="w-100" onClick={() => window.location.href = '/heads'}>
//                 Manage Heads
//               </Button>
//             </Col>
//             <Col md={3} className="text-center mb-3">
//               <Button variant="outline-success" className="w-100" onClick={() => window.location.href = '/ledgers'}>
//                 Manage Ledgers
//               </Button>
//             </Col>
//             <Col md={3} className="text-center mb-3">
//               <Button variant="outline-warning" className="w-100" onClick={handleRefresh}>
//                 Refresh Data
//               </Button>
//             </Col>
//           </Row>
//         </Card.Body>
//       </Card>
//     </div>
//   );
// }