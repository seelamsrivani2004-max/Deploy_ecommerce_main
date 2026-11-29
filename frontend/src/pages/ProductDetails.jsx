import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import QuantitySelector from "../components/QuantitySelector";
import StarRating from "../components/StarRating";
import Products from "./Products";
import { useCart } from "../context/CartContext";
import useAuth from "../hooks/useAuth";
import { useAxios } from "../hooks/useAxios";
import { formatCurrency } from "../utils/currency";

const ProductDetail = () => {
  const [product, setProduct] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [cartError, setCartError] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewLoadError, setReviewLoadError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [isEligibleToReview, setIsEligibleToReview] = useState(false);
  const [myRating, setMyRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { id } = useParams();
  const navigate = useNavigate();
  const { api: authenticatedApi } = useAxios();
  const { state, dispatch } = useCart();

  const { auth } = useAuth();
  const accessToken = auth?.accessToken;

  const cartItem = state.items.find(
    (item) =>
      item.product === product?.id &&
      item.size === selectedSize &&
      item.color === selectedColor
  );
  const isInCart = !!cartItem;
  const productImages =
    product?.images?.length > 0
      ? product.images
      : product?.image
        ? [product.image]
        : [];
  const similarFilters = product?.category
    ? {
        category: product.category,
        ...(product.audience ? { audience: product.audience } : {}),
        ...(product.subcategory ? { subcategory: product.subcategory } : {}),
      }
    : product?.brand
      ? { brand: product.brand }
      : null;

  useEffect(() => {
    if (productImages.length < 2) return undefined;
    const intervalId = window.setInterval(() => {
      setActiveImageIndex(
        (currentIndex) => (currentIndex + 1) % productImages.length
      );
    }, 3500);
    return () => window.clearInterval(intervalId);
  }, [productImages.length]);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/products/${id}/`);
        setProduct(response.data);
        setActiveImageIndex(0);
        setSelectedSize("");
        setSelectedColor("");
        setError(null);
      } catch (err) {
        console.error("Error fetching product details:", err);
        if (err.response && err.response.status === 404) {
          setError("Product Not Found");
        } else {
          setError("Failed to load product details.");
        }
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProduct();
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    setReviews([]);
    setReviewsLoading(true);
    setReviewLoadError("");
    setIsEligibleToReview(false);
    setMyRating(0);
    setReviewText("");

    const fetchReviews = async () => {
      try {
        const response = await api.get(`/products/${id}/reviews/`);
        if (!Array.isArray(response.data)) {
          throw new Error("Unexpected product reviews response.");
        }
        if (active) setReviews(response.data);
      } catch (err) {
        if (err.response?.status === 404) {
          if (active) setReviews([]);
        } else {
          console.error("Error fetching product reviews:", err);
          if (active) {
            setReviewLoadError(
              "Could not load customer reviews. Please try again."
            );
          }
        }
      } finally {
        if (active) setReviewsLoading(false);
      }
    };

    const fetchReviewEligibility = async () => {
      if (!accessToken) return;
      try {
        const response = await authenticatedApi.get("/products/my-ratings/");
        if (!Array.isArray(response.data)) {
          throw new Error("Unexpected purchased ratings response.");
        }
        const purchasedProduct = response.data.find(
          (item) => String(item.product_id) === String(id)
        );
        if (active && purchasedProduct) {
          setIsEligibleToReview(true);
          setMyRating(purchasedProduct.rating || 0);
          setReviewText(purchasedProduct.review || "");
        }
      } catch (err) {
        console.error("Error checking product review eligibility:", err);
        if (active) {
          setReviewLoadError(
            "Could not check your review eligibility. Please try again."
          );
        }
      }
    };

    fetchReviews();
    fetchReviewEligibility();
    return () => {
      active = false;
    };
  }, [id, accessToken, authenticatedApi]);

  const submitReview = async (event) => {
    event.preventDefault();
    const trimmedReview = reviewText.trim();
    if (!myRating || !trimmedReview) {
      setReviewError("Choose a star rating and write a review.");
      return;
    }

    setSavingReview(true);
    setReviewError("");
    try {
      const response = await authenticatedApi.post(
        `/products/${product.id}/rating/`,
        { rating: myRating, review: trimmedReview }
      );
      setProduct((current) => ({
        ...current,
        average_rating: response.data.average_rating,
        rating_count: response.data.rating_count,
      }));
      setReviews((current) => [
        {
          id: response.data.id,
          user_name: response.data.user_name,
          rating: response.data.rating,
          review: response.data.review,
          updated_at: response.data.updated_at,
        },
        ...current.filter(
          (item) => item.user_name !== response.data.user_name
        ),
      ]);
    } catch (err) {
      console.error("Could not save product review:", err);
      setReviewError(
        err.response?.data?.detail ||
          err.response?.data?.rating?.[0] ||
          err.response?.data?.review?.[0] ||
          "Could not save your review. Please try again."
      );
    } finally {
      setSavingReview(false);
    }
  };

  const fetchCartData = useCallback(async () => {
    dispatch({ type: "START_LOADING" });
    try {
      const response = await authenticatedApi.get("/cart/");
      const items =
        response.data.items ||
        (Array.isArray(response.data) ? response.data : []);

      dispatch({
        type: "SET_CART",
        payload: {
          items: items,
          subtotal: response.data.subtotal || 0,
          total: response.data.grand_total || 0,
          itemCount: items?.length,
        },
      });
    } catch (err) {
      console.error("Failed to load cart:", err);
      dispatch({ type: "STOP_LOADING" });
    }
  }, [authenticatedApi, dispatch]);

  useEffect(() => {
    if (accessToken) fetchCartData();
  }, [accessToken, fetchCartData]);

  const handleUpdateQuantity = async (itemId, change) => {
    if (!accessToken) {
      const item = state.items.find((cartItem) => cartItem.id === itemId);
      if (item) {
        dispatch({
          type: "UPDATE_GUEST_ITEM",
          payload: { itemId, quantity: item.quantity + change },
        });
      }
      return;
    }

    try {
      await authenticatedApi.patch(`/cart/items/${itemId}/`, { change });
      fetchCartData();
    } catch (err) {
      console.error("Update failed", err);
    }
  };

  const handleAddToCart = async () => {
    if (product.sizes?.length && !selectedSize) {
      setCartError("Please select a size.");
      return;
    }
    if (product.colors?.length && !selectedColor) {
      setCartError("Please select a color.");
      return;
    }

    if (!accessToken) {
      dispatch({
        type: "ADD_GUEST_ITEM",
        payload: {
          item: {
            id: `guest:${product.id}:${selectedSize}:${selectedColor}`,
            product: product.id,
            product_name: product.name,
            price: product.price,
            tax_percent: product.tax_percent || 0,
            stock: product.stock,
            quantity: 1,
            size: selectedSize,
            color: selectedColor,
          },
        },
      });
      setCartError("");
      return;
    }

    try {
      const response = await authenticatedApi.post("/cart/add/", {
        product_id: product.id,
        quantity: 1,
        size: selectedSize,
        color: selectedColor,
      });

      setCartError("");
      dispatch({
        type: "SET_CART",
        payload: {
          items: response.data.items,
          subtotal: response.data.subtotal || 0,
          total: response.data.grand_total || 0,
          itemCount: response?.data?.items?.length,
        },
      });
    } catch (err) {
      console.error("Failed to add to cart:", err);
      setCartError(err.response?.data?.error || "Failed to add to cart.");
    }
  };

  if (loading) {
    return (
      <>
        <div
          className="container py-5 text-center"
          style={{ minHeight: "50vh" }}
        >
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </>
    );
  }

  if (error || !product) {
    return (
      <>
        <div className="container py-5">
          <div className="alert alert-danger text-center">
            <h4 className="alert-heading">{error || "Product Not Found"}</h4>
            <p>
              The product you're looking for doesn't exist or could not be
              loaded.
            </p>
            <button className="btn btn-primary" onClick={() => navigate("/")}>
              Back to Products
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="py-5 min-vh-100">
        <div className="container">
          <nav aria-label="breadcrumb" className="mb-4">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <button
                  className="btn btn-link p-0"
                  onClick={() => navigate("/")}
                >
                  Home
                </button>
              </li>
              <li className="breadcrumb-item">
                <button
                  className="btn btn-link p-0"
                  onClick={() => navigate("/#products")}
                >
                  Products
                </button>
              </li>
              <li className="breadcrumb-item active">{product?.name}</li>
            </ol>
          </nav>

          <div className="row mb-5">
            <div className="col-lg-6 mb-4">
              <div className="product-gallery">
                {productImages.length > 0 ? (
                  <>
                    <img
                      src={productImages[activeImageIndex]}
                      alt={`${product.name} ${activeImageIndex + 1}`}
                      className="product-gallery-image"
                    />
                    {productImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="product-gallery-control product-gallery-previous"
                          aria-label="Previous product image"
                          onClick={() =>
                            setActiveImageIndex(
                              (activeImageIndex - 1 + productImages.length) %
                                productImages.length
                            )
                          }
                        >
                          <i className="bi bi-chevron-left" />
                        </button>
                        <button
                          type="button"
                          className="product-gallery-control product-gallery-next"
                          aria-label="Next product image"
                          onClick={() =>
                            setActiveImageIndex(
                              (activeImageIndex + 1) % productImages.length
                            )
                          }
                        >
                          <i className="bi bi-chevron-right" />
                        </button>
                        <div className="product-gallery-indicators">
                          {productImages.map((image, index) => (
                            <button
                              key={`${image}-${index}`}
                              type="button"
                              className={`product-gallery-indicator ${
                                index === activeImageIndex ? "active" : ""
                              }`}
                              aria-label={`Show product image ${index + 1}`}
                              aria-current={index === activeImageIndex}
                              onClick={() => setActiveImageIndex(index)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="product-gallery-placeholder">
                    No image available
                  </div>
                )}
              </div>
            </div>

            <div className="col-lg-6">
              <h1 className="display-6 fw-bold mb-3">{product?.name}</h1>
              {product?.brand && (
                <p className="text-muted text-uppercase small mb-2">
                  {product.brand}
                </p>
              )}
              {product?.rating_count > 0 && (
                <div className="d-flex align-items-center gap-2 mb-3">
                  <StarRating
                    value={Math.round(product.average_rating)}
                    label={`Rated ${Number(product.average_rating).toFixed(
                      1
                    )} out of 5 stars`}
                  />
                  <span className="text-muted">
                    {Number(product.average_rating).toFixed(1)} (
                    {product.rating_count}{" "}
                    {product.rating_count === 1 ? "rating" : "ratings"})
                  </span>
                </div>
              )}

              <div className="mb-3">
                <span className="h2 text-primary fw-bold">
                  {formatCurrency(product?.price)}
                </span>
                {product?.stock === 0 && (
                  <span className="ms-3 text-danger">
                    <i className="bi bi-x-circle-fill me-1"></i>
                    Out of stock
                  </span>
                )}
              </div>

              <p className="lead mb-4">{product?.description}</p>

              {product.sizes?.length > 0 && (
                <fieldset className="mb-4">
                  <legend className="fs-6 fw-semibold">Select size</legend>
                  <div className="d-flex flex-wrap gap-2">
                    {product.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        className={`btn ${
                          selectedSize === size
                            ? "btn-primary"
                            : "btn-outline-secondary"
                        }`}
                        aria-pressed={selectedSize === size}
                        onClick={() => {
                          setSelectedSize(size);
                          setCartError("");
                        }}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {product.colors?.length > 0 && (
                <fieldset className="mb-4">
                  <legend className="fs-6 fw-semibold">Select color</legend>
                  <div className="d-flex flex-wrap gap-2">
                    {product.colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={`btn ${
                          selectedColor === color
                            ? "btn-primary"
                            : "btn-outline-secondary"
                        }`}
                        aria-pressed={selectedColor === color}
                        onClick={() => {
                          setSelectedColor(color);
                          setCartError("");
                        }}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {cartError && (
                <div className="alert alert-danger py-2" role="alert">
                  {cartError}
                </div>
              )}

              {/* Conditional Quantity Section */}
              <div className="mb-4">
                {isInCart ? (
                  <>
                    <h6 className="mb-3">Quantity in Cart:</h6>
                    <QuantitySelector
                      quantity={cartItem?.quantity}
                      onQuantityChange={(newQty) => {
                        const diff = newQty - cartItem?.quantity;
                        handleUpdateQuantity(cartItem?.id, diff);
                      }}
                      max={product?.stock}
                    />
                  </>
                ) : (
                  <p className="text-muted small">Not in your cart yet.</p>
                )}
              </div>

              {/* Conditional Action Buttons */}
              <div className="d-flex gap-3">
                {isInCart ? (
                  <button
                    className="btn btn-success btn-lg flex-fill"
                    onClick={() => navigate("/cart")}
                  >
                    <i className="bi bi-cart-check me-2"></i>
                    Go to Cart
                  </button>
                ) : (
                  <button
                    className="btn btn-primary btn-lg flex-fill"
                    onClick={handleAddToCart}
                    disabled={product?.stock === 0}
                  >
                    <i className="bi bi-cart-plus me-2"></i>
                    Add to Cart
                  </button>
                )}
                <button
                  className="btn btn-outline-primary btn-lg"
                  onClick={() => navigate("/cart")}
                >
                  <i className="bi bi-eye"></i>
                </button>
              </div>

              <div className="mt-4 p-3 bg-light rounded">
                <div className="row text-center">
                  <div className="col">
                    <i className="bi bi-shield-check text-success h4 mb-2 d-block"></i>
                    <small>Secure Payment</small>
                  </div>
                  <div className="col">
                    <i className="bi bi-truck text-primary h4 mb-2 d-block"></i>
                    <small>Fast Delivery</small>
                  </div>
                  <div className="col">
                    <i className="bi bi-arrow-clockwise text-info h4 mb-2 d-block"></i>
                    <small>Easy Returns</small>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <section className="border-top pt-4" aria-labelledby="reviews-heading">
            <h2 id="reviews-heading" className="h3 mb-4">
              Customer reviews ({reviews.length})
            </h2>

            {reviewLoadError && (
              <div className="alert alert-danger" role="alert">
                {reviewLoadError}
              </div>
            )}

            {isEligibleToReview ? (
              <form className="mb-5" onSubmit={submitReview}>
                <h3 className="h5">Write your review</h3>
                <div className="mb-3">
                  <StarRating
                    value={myRating}
                    label={`Your rating for ${product.name}`}
                    onRate={setMyRating}
                    disabled={savingReview}
                  />
                </div>
                <label htmlFor="product-review" className="form-label">
                  Review
                </label>
                <textarea
                  id="product-review"
                  className="form-control mb-3"
                  rows="4"
                  maxLength="2000"
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
                  placeholder="Share what you think about this product"
                  required
                />
                {reviewError && (
                  <div className="alert alert-danger py-2" role="alert">
                    {reviewError}
                  </div>
                )}
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingReview || !myRating || !reviewText.trim()}
                >
                  {savingReview ? "Submitting..." : "Submit review"}
                </button>
              </form>
            ) : null}

            {reviewsLoading ? (
              <p className="text-muted">Loading reviews...</p>
            ) : reviews.length > 0 ? (
              <div className="d-flex flex-column gap-3">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    className="border rounded p-3"
                  >
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                      <strong>{review.user_name}</strong>
                      <StarRating
                        value={review.rating}
                        label={`${review.user_name} rated this product ${review.rating} out of 5 stars`}
                      />
                    </div>
                    <p className="mb-0">
                      {review.review || "No written review."}
                    </p>
                  </article>
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </div>
      {similarFilters && (
        <Products
          filters={similarFilters}
          excludeProductId={product.id}
          title="Similar products"
        />
      )}
    </>
  );
};

export default ProductDetail;
