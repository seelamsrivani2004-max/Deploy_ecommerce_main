import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import OrderDetail from "../components/OrderDetail";
import useAuth from "../hooks/useAuth";
import { useAxios } from "../hooks/useAxios";
import { formatCurrency } from "../utils/currency";

const DashboardHome = () => {
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const { auth } = useAuth();
  const accessToken = auth?.accessToken;
  const { api } = useAxios();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsInitialLoading(true);

        const [profileRes, ordersRes] = await Promise.all([
          api.get("/profile/"), // Show username and email in dashboard
          api.get("/orders/"),
        ]);

        setProfile(profileRes.data);
        setOrders([...ordersRes.data].reverse());
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setIsInitialLoading(false);
      }
    };

    if (accessToken) {
      fetchDashboardData();
    } else {
      setIsInitialLoading(false);
    }
  }, [accessToken, api]);

  const getStatusSettings = (status) => {
    switch (status) {
      case "PENDING":
        return { color: "warning", textClass: "text-dark" };
      case "CONFIRMED":
        return { color: "info", textClass: "text-dark" };
      case "DELIVERED":
        return { color: "success", textClass: "text-success" };
      default:
        return { color: "secondary", textClass: "text-secondary" };
    }
  };

  if (isInitialLoading) {
    return (
      <div
        className="col-lg-9 d-flex justify-content-center align-items-center"
        style={{ minHeight: "400px" }}
      >
        <div className="text-center">
          <div className="spinner-border text-primary mb-2" role="status"></div>
          <p className="text-muted small">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <main className="col-lg-9">
        <header className="mb-4">
          <h2 className="fw-bold">
            Welcome back, {profile?.username || "User"}!
          </h2>
          <p className="text-muted">
            Manage your account and track your recent orders.
          </p>
        </header>

        {/* Profile Detail Card */}
        <section className="card border-0 shadow-sm mb-4">
          <div className="card-header bg-white py-3 border-bottom-0 d-flex justify-content-between align-items-center">
            <h5 className="mb-0 fw-bold">Profile Details</h5>
            <Link
              to="/dashboard/profile"
              className="btn btn-outline-primary btn-sm"
            >
              Edit profile
            </Link>
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-sm-6">
                <label className="text-muted small d-block">Username</label>
                <span className="fw-semibold">{profile?.username}</span>
              </div>
              <div className="col-sm-6">
                <label className="text-muted small d-block">
                  Email Address
                </label>
                <span className="fw-semibold">{profile?.email}</span>
              </div>
              <div className="col-sm-6">
                <label className="text-muted small d-block">Name</label>
                <span className="fw-semibold">
                  {[profile?.first_name, profile?.last_name]
                    .filter(Boolean)
                    .join(" ") || "Not provided"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Orders Table */}
        <section className="card border-0 shadow-sm">
          <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center border-bottom-0">
            <h5 className="mb-0 fw-bold">Orders</h5>
            <Link
              to="/dashboard/orders"
              className="btn btn-link text-decoration-none btn-sm"
            >
              View All
            </Link>
          </div>
          <div className="table-responsive">
            <table className="table align-middle mb-0 text-nowrap">
              <thead className="table-light">
                <tr>
                  <th className="ps-4">Order ID</th>
                  <th>Date</th>
                  <th>Subtotal</th>
                  <th>Total (Inc. Tax)</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th className="text-end pe-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.length > 0 ? (
                  orders.map((order) => {
                    const { color, textClass } = getStatusSettings(
                      order.status
                    );
                    return (
                      <tr key={order.id}>
                        <td className="ps-4 text-primary fw-medium">
                          #{order.id}
                        </td>
                        <td>
                          {new Date(order.created_at).toLocaleDateString()}
                        </td>
                        <td>{formatCurrency(order.subtotal)}</td>
                        <td className="fw-bold">
                          {formatCurrency(order.grand_total)}
                        </td>
                        <td>
                          {order.payment_method === "DEMO_CARD"
                            ? "Demo card"
                            : "Cash on delivery"}
                        </td>
                        <td>
                          <span
                            className={`badge bg-${color}-subtle ${textClass} border border-${color}-subtle px-3 py-2 rounded-pill`}
                            style={{ fontSize: "0.75rem" }}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="text-end pe-4">
                          <button
                            className="btn btn-sm btn-light border"
                            onClick={() => setSelectedOrderId(order.id)}
                          >
                            Details &amp; review
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7" className="text-center py-4 text-muted">
                      No orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        <OrderDetail
          orderId={selectedOrderId}
          isOpen={Boolean(selectedOrderId)}
          onClose={() => setSelectedOrderId(null)}
        />
      </main>
    </>
  );
};

export default DashboardHome;
