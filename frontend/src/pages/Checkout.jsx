import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import useAuth from "../hooks/useAuth";
import { useAxios } from "../hooks/useAxios";
import { GUEST_CART_KEY } from "../api/cart";
import { formatCurrency } from "../utils/currency";

const Checkout = () => {
  const { state: cartState, dispatch } = useCart();
  const navigate = useNavigate();
  const { api } = useAxios();

  const [currentStep, setCurrentStep] = useState(1);
  const [shippingAddress, setShippingAddress] = useState({
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
  });

  const [errors, setErrors] = useState({});
  const [paymentMethod, setPaymentMethod] = useState("");
  const [cardDetails, setCardDetails] = useState({
    name: "",
    number: "",
    expiry: "",
    cvv: "",
  });
  const [paymentErrors, setPaymentErrors] = useState({});
  const [orderError, setOrderError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const [profile, setProfile] = useState(null);
  const { auth } = useAuth();
  const accessToken = auth?.accessToken;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/profile/");
        setProfile(response.data);
      } catch (error) {
        console.error("Failed to fetch profile:", error);
      }
    };

    if (accessToken) {
      fetchProfile();
    } else {
      setProfile(null);
    }
  }, [accessToken, api]);

  // Redirect if cart is empty
  if (cartState.items.length === 0) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning text-center">
          <h4>Your cart is empty</h4>
          <p>Add some items to your cart before proceeding to checkout.</p>
          <button className="btn btn-primary" onClick={() => navigate("/")}>
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  if (!accessToken) {
    return (
      <div className="container py-5" style={{ minHeight: "70vh" }}>
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-6">
            <div className="card border-0 shadow-sm text-center p-4">
              <div className="card-body">
                <i className="bi bi-person-lock display-4 text-primary mb-3"></i>
                <h2 className="fw-bold">Sign in to checkout</h2>
                <p className="text-muted">
                  Your cart is saved. Sign in or create an account to continue
                  with checkout.
                </p>
                <div className="d-flex flex-column flex-sm-row justify-content-center gap-2">
                  <Link
                    className="btn btn-primary"
                    to="/signup?next=/checkout"
                  >
                    Create account
                  </Link>
                  <Link
                    className="btn btn-outline-primary"
                    to="/login?next=/checkout"
                  >
                    Sign in
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const validateShippingForm = () => {
    const newErrors = {};

    if (!shippingAddress.phone.trim()) newErrors.phone = "Phone is required";
    if (!shippingAddress.address.trim())
      newErrors.address = "Address is required";
    if (!shippingAddress.city.trim()) newErrors.city = "City is required";
    if (!shippingAddress.state.trim()) newErrors.state = "State is required";
    if (!shippingAddress.zipCode.trim())
      newErrors.zipCode = "ZIP code is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleShippingSubmit = (e) => {
    e.preventDefault();
    if (validateShippingForm()) setCurrentStep(2);
  };

  const handlePlaceOrder = async (method) => {
    setIsProcessing(true);
    setOrderError("");

    try {
      const response = await api.post("/orders/place/", {
        shippingAddress: shippingAddress,
        payment_method: method,
      });

      if (response.status === 201 || response.status === 200) {
        dispatch({
          type: "SET_CART",
          payload: {
            items: [],
            subtotal: 0,
            total: 0,
            itemCount: 0,
          },
        });
        localStorage.removeItem(GUEST_CART_KEY);
        navigate(`/order/success/${response.data.id || ""}`);
      }
    } catch (error) {
      console.error("Order error:", error);
      setOrderError(
        error.response?.data?.details ||
          error.response?.data?.error ||
          error.response?.data?.message ||
          "Order placement failed"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCardPaymentSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    const cardNumber = cardDetails.number.replace(/\D/g, "");

    if (!cardDetails.name.trim()) newErrors.name = "Name is required.";
    if (cardNumber.length < 12 || cardNumber.length > 19) {
      newErrors.number = "Enter a valid demo card number.";
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardDetails.expiry)) {
      newErrors.expiry = "Use MM/YY format.";
    }
    if (!/^\d{3,4}$/.test(cardDetails.cvv)) {
      newErrors.cvv = "Enter a 3 or 4 digit security code.";
    }

    setPaymentErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    await handlePlaceOrder("DEMO_CARD");
  };

  const updateCardDetails = (field, value) => {
    setCardDetails((currentDetails) => ({
      ...currentDetails,
      [field]: value,
    }));
    setPaymentErrors((currentErrors) => ({ ...currentErrors, [field]: "" }));
  };

  return (
    <>
      <div className="container py-5">
        <div className="row mb-4">
          <div className="col">
            <h1 className="display-5 fw-bold">Checkout</h1>
            <div className="d-flex align-items-center mb-3">
              <div
                className={`badge ${
                  currentStep >= 1 ? "bg-primary" : "bg-secondary"
                } me-2`}
              >
                1
              </div>
              <span
                className={
                  currentStep >= 1 ? "text-primary fw-semibold" : "text-muted"
                }
              >
                Shipping
              </span>
              <i className="bi bi-arrow-right mx-2 text-muted"></i>
              <div
                className={`badge ${
                  currentStep >= 2 ? "bg-primary" : "bg-secondary"
                } me-2`}
              >
                2
              </div>
              <span
                className={
                  currentStep >= 2 ? "text-primary fw-semibold" : "text-muted"
                }
              >
                Payment
              </span>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-lg-8">
            {/* STEP 1: SHIPPING FORM */}
            {currentStep === 1 && (
              <div className="card mb-4">
                <div className="card-header">
                  <h5 className="mb-0">Shipping Information</h5>
                </div>
                <div className="card-body">
                  <form onSubmit={handleShippingSubmit}>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <label className="form-label">Email *</label>
                        <input
                          type="email"
                          className="form-control"
                          value={profile?.email}
                          disabled
                        />
                        <div className="invalid-feedback">{errors.email}</div>
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label">Phone *</label>
                        <input
                          type="tel"
                          className={`form-control ${
                            errors.phone ? "is-invalid" : ""
                          }`}
                          value={shippingAddress.phone}
                          onChange={(e) =>
                            setShippingAddress({
                              ...shippingAddress,
                              phone: e.target.value,
                            })
                          }
                        />
                        <div className="invalid-feedback">{errors.phone}</div>
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Address *</label>
                      <input
                        type="text"
                        className={`form-control ${
                          errors.address ? "is-invalid" : ""
                        }`}
                        value={shippingAddress.address}
                        onChange={(e) =>
                          setShippingAddress({
                            ...shippingAddress,
                            address: e.target.value,
                          })
                        }
                      />
                      <div className="invalid-feedback">{errors.address}</div>
                    </div>
                    <div className="row">
                      <div className="col-md-4 mb-3">
                        <label className="form-label">City *</label>
                        <input
                          type="text"
                          className={`form-control ${
                            errors.city ? "is-invalid" : ""
                          }`}
                          value={shippingAddress.city}
                          onChange={(e) =>
                            setShippingAddress({
                              ...shippingAddress,
                              city: e.target.value,
                            })
                          }
                        />
                        <div className="invalid-feedback">{errors.city}</div>
                      </div>
                      <div className="col-md-4 mb-3">
                        <label className="form-label">State *</label>
                        <input
                          type="text"
                          className={`form-control ${
                            errors.state ? "is-invalid" : ""
                          }`}
                          value={shippingAddress.state}
                          onChange={(e) =>
                            setShippingAddress({
                              ...shippingAddress,
                              state: e.target.value,
                            })
                          }
                        />
                        <div className="invalid-feedback">{errors.state}</div>
                      </div>
                      <div className="col-md-4 mb-3">
                        <label className="form-label">ZIP Code *</label>
                        <input
                          type="text"
                          className={`form-control ${
                            errors.zipCode ? "is-invalid" : ""
                          }`}
                          value={shippingAddress.zipCode}
                          onChange={(e) =>
                            setShippingAddress({
                              ...shippingAddress,
                              zipCode: e.target.value,
                            })
                          }
                        />
                        <div className="invalid-feedback">{errors.zipCode}</div>
                      </div>
                    </div>
                    <div className="d-flex justify-content-between">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => navigate("/cart")}
                      >
                        <i className="bi bi-arrow-left me-2"></i>Back to Cart
                      </button>
                      <button type="submit" className="btn btn-primary">
                        Continue to Payment{" "}
                        <i className="bi bi-arrow-right ms-2"></i>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* STEP 2: PAYMENT / REVIEW */}
            {currentStep === 2 && (
              <div className="card mb-4">
                <div className="card-header">
                  <h5 className="mb-0">Choose how to pay</h5>
                </div>
                <div className="card-body py-4">
                  {orderError && (
                    <div className="alert alert-danger" role="alert">
                      {orderError}
                    </div>
                  )}
                  <p className="text-muted">
                    Select cash on delivery or use the simulated card payment.
                  </p>
                  <div className="alert alert-light border text-start">
                    <h6>Shipping to:</h6>
                    <p className="small mb-0">
                      {shippingAddress.address}, {shippingAddress.city},{" "}
                      {shippingAddress.state} {shippingAddress.zipCode}
                      <br />
                      {shippingAddress.phone}
                    </p>
                  </div>

                  <div className="row g-3 mb-4">
                    <div className="col-md-6">
                      <button
                        type="button"
                        className={`payment-option w-100 ${
                          paymentMethod === "CASH_ON_DELIVERY" ? "selected" : ""
                        }`}
                        aria-pressed={paymentMethod === "CASH_ON_DELIVERY"}
                        onClick={() => setPaymentMethod("CASH_ON_DELIVERY")}
                      >
                        <i className="bi bi-truck fs-3 text-primary"></i>
                        <span className="fw-semibold">Cash on delivery</span>
                        <small className="text-muted">
                          Pay when your order arrives
                        </small>
                      </button>
                    </div>
                    <div className="col-md-6">
                      <button
                        type="button"
                        className={`payment-option w-100 ${
                          paymentMethod === "DEMO_CARD" ? "selected" : ""
                        }`}
                        aria-pressed={paymentMethod === "DEMO_CARD"}
                        onClick={() => setPaymentMethod("DEMO_CARD")}
                      >
                        <div className="d-flex gap-2">
                          <span className="payment-card-logo visa">VISA</span>
                          <span className="payment-card-logo mastercard">
                            <span />
                            <span />
                          </span>
                        </div>
                        <span className="fw-semibold">Proceed to pay</span>
                        <small className="text-muted">
                          Simulated card payment for demo only
                        </small>
                      </button>
                    </div>
                  </div>

                  {paymentMethod === "CASH_ON_DELIVERY" && (
                    <button
                      type="button"
                      className="btn btn-success"
                      onClick={() => handlePlaceOrder("CASH_ON_DELIVERY")}
                      disabled={isProcessing}
                    >
                      {isProcessing
                        ? "Confirming order..."
                        : "Confirm cash on delivery"}
                    </button>
                  )}

                  {paymentMethod === "DEMO_CARD" && (
                    <form
                      className="border rounded-3 p-3 p-md-4 mb-4"
                      onSubmit={handleCardPaymentSubmit}
                    >
                      <div className="payment-card-preview mb-3">
                        <div className="d-flex justify-content-between">
                          <span>CLICKMART DEMO</span>
                          <i className="bi bi-wifi fs-5" />
                        </div>
                        <i className="bi bi-credit-card-2-front payment-card-chip" />
                        <div className="payment-card-number">
                          {cardDetails.number || "•••• •••• •••• 4242"}
                        </div>
                        <div className="d-flex justify-content-between">
                          <span>{cardDetails.name || "CARDHOLDER NAME"}</span>
                          <span>{cardDetails.expiry || "MM/YY"}</span>
                        </div>
                      </div>
                      <div className="alert alert-warning text-start small">
                        Demo payment only. Do not enter real card details. No
                        actual charge will be made.
                      </div>
                      <div className="row text-start">
                        <div className="col-12 mb-3">
                          <label className="form-label" htmlFor="card-name">
                            Name on card
                          </label>
                          <input
                            id="card-name"
                            className={`form-control ${
                              paymentErrors.name ? "is-invalid" : ""
                            }`}
                            autoComplete="cc-name"
                            value={cardDetails.name}
                            onChange={(event) =>
                              updateCardDetails("name", event.target.value)
                            }
                          />
                          <div className="invalid-feedback">
                            {paymentErrors.name}
                          </div>
                        </div>
                        <div className="col-md-6 mb-3">
                          <label className="form-label" htmlFor="card-number">
                            Card number
                          </label>
                          <input
                            id="card-number"
                            className={`form-control ${
                              paymentErrors.number ? "is-invalid" : ""
                            }`}
                            inputMode="numeric"
                            autoComplete="cc-number"
                            maxLength={23}
                            value={cardDetails.number}
                            onChange={(event) =>
                              updateCardDetails("number", event.target.value)
                            }
                          />
                          <div className="invalid-feedback">
                            {paymentErrors.number}
                          </div>
                        </div>
                        <div className="col-6 col-md-3 mb-3">
                          <label className="form-label" htmlFor="card-expiry">
                            Expiry
                          </label>
                          <input
                            id="card-expiry"
                            className={`form-control ${
                              paymentErrors.expiry ? "is-invalid" : ""
                            }`}
                            placeholder="MM/YY"
                            autoComplete="cc-exp"
                            maxLength={5}
                            value={cardDetails.expiry}
                            onChange={(event) =>
                              updateCardDetails("expiry", event.target.value)
                            }
                          />
                          <div className="invalid-feedback">
                            {paymentErrors.expiry}
                          </div>
                        </div>
                        <div className="col-6 col-md-3 mb-3">
                          <label className="form-label" htmlFor="card-cvv">
                            Security code
                          </label>
                          <input
                            id="card-cvv"
                            className={`form-control ${
                              paymentErrors.cvv ? "is-invalid" : ""
                            }`}
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            maxLength={4}
                            value={cardDetails.cvv}
                            onChange={(event) =>
                              updateCardDetails("cvv", event.target.value)
                            }
                          />
                          <div className="invalid-feedback">
                            {paymentErrors.cvv}
                          </div>
                        </div>
                      </div>
                      <div className="d-flex justify-content-end">
                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={isProcessing}
                        >
                          {isProcessing
                            ? "Processing demo payment..."
                            : "Pay and place order"}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="d-flex justify-content-between">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setCurrentStep(1)}
                    >
                      <i className="bi bi-arrow-left me-2"></i>Back to Shipping
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="col-lg-4">
            <div className="card sticky-top" style={{ top: "100px" }}>
              <div className="card-header">
                <h5 className="mb-0">Order Summary</h5>
              </div>
              <div className="card-body">
                <div className="mb-3">
                  {cartState?.items?.map((item) => (
                    <div
                      key={item?.id}
                      className="d-flex justify-content-between align-items-center mb-2"
                    >
                      <div className="d-flex align-items-center">
                        <div>
                          <small className="fw-semibold">
                            {item?.product_name}
                          </small>
                          {item?.stock === 0 && (
                            <>
                              <br />
                              <small className="text-danger">
                                Out of stock
                              </small>
                            </>
                          )}
                          {(item?.size || item?.color) && (
                            <>
                              <br />
                              <small className="text-muted">
                                {[
                                  item.size && `Size: ${item.size}`,
                                  item.color && `Color: ${item.color}`,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </small>
                            </>
                          )}
                          <br />
                          <small className="text-muted">
                            Qty: {item?.quantity}
                          </small>
                        </div>
                      </div>
                      <small className="fw-semibold">
                        {formatCurrency(item?.price * item?.quantity)}
                      </small>
                    </div>
                  ))}
                </div>
                <hr />
                <div className="d-flex justify-content-between mb-2">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(cartState?.subtotal)}</span>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span>Shipping:</span>
                  <span>Free</span>
                </div>
                <div className="d-flex justify-content-between mb-3">
                  <span>Tax:</span>
                  <span>
                    {formatCurrency(cartState?.total - cartState?.subtotal)}
                  </span>
                </div>
                <hr />
                <div className="d-flex justify-content-between mb-3">
                  <strong>Total:</strong>
                  <strong className="text-primary h5">
                    {formatCurrency(cartState?.total)}
                  </strong>
                </div>
                <div className="text-center text-muted">
                  <small>
                    <i className="bi bi-shield-check me-1"></i>Secure checkout
                    with SSL encryption
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Checkout;
