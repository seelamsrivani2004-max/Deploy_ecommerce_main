import { Calendar, CreditCard, Hash, MapPin, Package } from "lucide-react";
import { useEffect, useState } from "react";
import StarRating from "./StarRating";
import { useAxios } from "../hooks/useAxios";
import useAuth from "../hooks/useAuth";
import { formatCurrency } from "../utils/currency";

const OrderDetail = ({ orderId, isOpen, onClose }) => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [reviewSaving, setReviewSaving] = useState({});
  const [reviewErrors, setReviewErrors] = useState({});
  const [reviewSaved, setReviewSaved] = useState({});
  const { api } = useAxios();
  const { auth } = useAuth();

  useEffect(() => {
    if (!orderId || !isOpen || !auth.accessToken) return undefined;

    const fetchOrder = async () => {
      try {
        setLoading(true);
        setError("");
        setOrder(null);
        setReviewDrafts({});
        setReviewErrors({});
        setReviewSaved({});
        const response = await api.get(`/orders/${orderId}/`);
        setOrder(response.data);
        try {
          const ratingsResponse = await api.get("/products/my-ratings/");
          if (!Array.isArray(ratingsResponse.data)) {
            throw new Error("Unexpected purchased ratings response.");
          }
          setReviewDrafts(
            Object.fromEntries(
              ratingsResponse.data.map(({ product_id, rating, review }) => [
                product_id,
                { rating: rating || 0, review: review || "" },
              ])
            )
          );
        } catch (ratingsError) {
          console.error("Could not load your existing product reviews:", ratingsError);
        }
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

  const updateReviewDraft = (productId, updates) => {
    setReviewDrafts((current) => ({
      ...current,
      [productId]: {
        rating: current[productId]?.rating || 0,
        review: current[productId]?.review || "",
        ...updates,
      },
    }));
    setReviewSaved((current) => ({ ...current, [productId]: false }));
    setReviewErrors((current) => ({ ...current, [productId]: "" }));
  };

  const submitReview = async (productId) => {
    const draft = reviewDrafts[productId] || { rating: 0, review: "" };
    const review = draft.review.trim();
    if (!draft.rating || !review) {
      setReviewErrors((current) => ({
        ...current,
        [productId]: "Choose a star rating and write a review.",
      }));
      return;
    }

    setReviewSaving((current) => ({ ...current, [productId]: true }));
    setReviewErrors((current) => ({ ...current, [productId]: "" }));
    try {
      const response = await api.post(`/products/${productId}/rating/`, {
        rating: draft.rating,
        review,
      });
      setReviewDrafts((current) => ({
        ...current,
        [productId]: { rating: response.data.rating, review: response.data.review },
      }));
      setReviewSaved((current) => ({ ...current, [productId]: true }));
    } catch (reviewError) {
      console.error("Could not save product review:", reviewError);
      setReviewErrors((current) => ({
        ...current,
        [productId]:
          reviewError.response?.data?.detail ||
          reviewError.response?.data?.rating?.[0] ||
          reviewError.response?.data?.review?.[0] ||
          "Could not save your review. Please try again.",
      }));
    } finally {
      setReviewSaving((current) => ({ ...current, [productId]: false }));
    }
  };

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

                  <section className="mb-4" aria-labelledby="order-reviews-title">
                    <h6 id="order-reviews-title" className="fw-bold mb-3">
                      Rate and review your purchases
                    </h6>
                    <div className="row g-3">
                      {order.items
                        ?.filter(
                          (item, index, items) =>
                            items.findIndex(
                              (otherItem) =>
                                otherItem.product === item.product
                            ) === index
                        )
                        .map((item) => {
                          const draft = reviewDrafts[item.product] || {
                            rating: 0,
                            review: "",
                          };
                          return (
                            <div className="col-12" key={item.product}>
                              <div className="border rounded-3 p-3">
                                <h6 className="fw-semibold">
                                  {item.product_name}
                                </h6>
                                <div className="mb-2">
                                  <StarRating
                                    value={draft.rating}
                                    label={`Your rating for ${item.product_name}`}
                                    onRate={(rating) =>
                                      updateReviewDraft(item.product, { rating })
                                    }
                                    disabled={reviewSaving[item.product]}
                                  />
                                </div>
                                <label
                                  htmlFor={`order-review-${item.product}`}
                                  className="form-label"
                                >
                                  Review
                                </label>
                                <textarea
                                  id={`order-review-${item.product}`}
                                  className="form-control mb-2"
                                  rows="3"
                                  maxLength="2000"
                                  value={draft.review}
                                  onChange={(event) =>
                                    updateReviewDraft(item.product, {
                                      review: event.target.value,
                                    })
                                  }
                                  placeholder="Share what you think about this product"
                                />
                                {reviewErrors[item.product] && (
                                  <div className="text-danger small mb-2" role="alert">
                                    {reviewErrors[item.product]}
                                  </div>
                                )}
                                {reviewSaved[item.product] && (
                                  <div className="text-success small mb-2" role="status">
                                    Your review has been saved.
                                  </div>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => submitReview(item.product)}
                                  disabled={
                                    reviewSaving[item.product] ||
                                    !draft.rating ||
                                    !draft.review.trim()
                                  }
                                >
                                  {reviewSaving[item.product]
                                    ? "Saving..."
                                    : "Submit review"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </section>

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
