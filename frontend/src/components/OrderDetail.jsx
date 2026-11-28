import { Calendar, CreditCard, Hash, MapPin, Package } from "lucide-react";
import { useEffect, useState } from "react";
import { useAxios } from "../hooks/useAxios";
import useAuth from "../hooks/useAuth";
import { formatCurrency } from "../utils/currency";

const OrderDetail = ({ orderId, isOpen, onClose }) => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { api } = useAxios();
  const { auth } = useAuth();

  useEffect(() => {
    if (!orderId || !isOpen || !auth.accessToken) return undefined;

    const fetchOrder = async () => {
      try {
        setLoading(true);
        setError("");
        setOrder(null);
        const response = await api.get(`/orders/${orderId}/`);
        setOrder(response.data);
      } catch (fetchError) {
        console.error("Error fetching order details:", fetchError);
        setError("Could not load this order. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
    return undefined;
  }, [api, auth.accessToken, isOpen, orderId]);

  if (!isOpen) return null;

  const paymentMethod =
    order?.payment_method === "DEMO_CARD"
      ? "Demo card payment"
      : "Cash on delivery";

  return (
    <>
      <div className="modal-backdrop fade show" onClick={onClose}></div>
      <div
        className="modal fade show d-block"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        style={{ backgroundColor: "rgba(0,0,0,0.2)" }}
      >
        <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
          <div className="modal-content border-0 shadow">
            <div className="modal-header bg-light">
              <h5 className="modal-title fw-bold" id="order-details-title">
                Order Details
              </h5>
              <button
                type="button"
                className="btn-close"
                aria-label="Close order details"
                onClick={onClose}
              />
            </div>
            <div className="modal-body p-4">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading order...</span>
                  </div>
                </div>
              ) : error ? (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              ) : order ? (
                <>
                  <div className="d-flex flex-wrap justify-content-between gap-3 border-bottom pb-3 mb-4">
                    <div>
                      <div className="d-flex align-items-center gap-2 text-primary fw-bold">
                        <Hash size={16} />
                        Order #{order.id}
                      </div>
                      <div className="d-flex align-items-center gap-2 text-muted small mt-1">
                        <Calendar size={14} />
                        {new Date(order.created_at).toLocaleDateString("en-GB")}
                      </div>
                    </div>
                    <span className="badge rounded-pill bg-primary align-self-start px-3 py-2">
                      {order.status}
                    </span>
                  </div>

                  <h6 className="fw-bold mb-3">
                    <Package size={17} className="me-2" />
                    Items
                  </h6>
                  <div className="table-responsive mb-4">
                    <table className="table align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>Product</th>
                          <th>Options</th>
                          <th>Qty</th>
                          <th>Price</th>
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items?.map((item) => (
                          <tr key={item.id}>
                            <td>{item.product_name}</td>
                            <td className="text-muted small">
                              {[item.size, item.color]
                                .filter(Boolean)
                                .join(" / ") || "—"}
                            </td>
                            <td>{item.quantity}</td>
                            <td>{formatCurrency(item.price)}</td>
                            <td>{formatCurrency(item.total_price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="row g-4">
                    <div className="col-md-6">
                      <h6 className="fw-bold mb-3">Payment</h6>
                      <div className="bg-light p-3 rounded-3">
                        <div className="d-flex align-items-center gap-2 mb-2">
                          <CreditCard size={16} />
                          <span>{paymentMethod}</span>
                        </div>
                        <div className="d-flex justify-content-between small mb-2">
                          <span className="text-muted">Payment status</span>
                          <span>{order.payment_status}</span>
                        </div>
                        <div className="d-flex justify-content-between small mb-2">
                          <span className="text-muted">Subtotal</span>
                          <span>{formatCurrency(order.subtotal)}</span>
                        </div>
                        <div className="d-flex justify-content-between small mb-2">
                          <span className="text-muted">Tax</span>
                          <span>{formatCurrency(order.tax_amount)}</span>
                        </div>
                        <div className="d-flex justify-content-between fw-bold border-top pt-2">
                          <span>Total</span>
                          <span className="text-primary">
                            {formatCurrency(order.grand_total)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <h6 className="fw-bold mb-3">Delivery details</h6>
                      <div className="d-flex gap-2 text-muted small">
                        <MapPin size={16} className="flex-shrink-0" />
                        <div>
                          <div>
                            {order.address}, {order.city}, {order.state}{" "}
                            {order.zip_code}
                          </div>
                          <div className="mt-1">{order.phone}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default OrderDetail;
