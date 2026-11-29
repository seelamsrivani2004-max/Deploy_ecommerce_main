import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import StarRating from "../components/StarRating";
import {
  formatCategoryLabel,
  normalizeCategoryValue,
} from "../data/categories";
import { formatCurrency } from "../utils/currency";

const Products = ({
  filters = {},
  excludeProductId = null,
  title = "",
}) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchParams] = useSearchParams();
  const searchTerm = title
    ? ""
    : searchParams.get("search")?.trim().toLowerCase() || "";

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await api.get("/products/");
        const productList = Array.isArray(response.data)
          ? response.data
          : response.data?.results;
        if (!Array.isArray(productList)) {
          throw new Error("Unexpected product response from the API.");
        }
        setProducts(productList);
        setError(null);
      } catch (err) {
        console.error("Error fetching products:", err);
        setError("Failed to load products. Please check your connection.");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  if (loading) {
    return (
      <section className="py-5 bg-light" style={{ minHeight: "50vh" }}>
        <div className="container d-flex justify-content-center align-items-center h-100">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-5 bg-light">
        <div className="container text-center">
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
          <button
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  const visibleProducts = products.filter((product) => {
    if (
      excludeProductId !== null &&
      String(product.id) === String(excludeProductId)
    ) {
      return false;
    }

    if (!searchTerm) {
      if (
        filters.category &&
        normalizeCategoryValue(product.category) !==
          normalizeCategoryValue(filters.category)
      ) {
        return false;
      }
      if (
        filters.audience &&
        normalizeCategoryValue(product.audience) !==
          normalizeCategoryValue(filters.audience)
      ) {
        return false;
      }
      if (
        filters.subcategory &&
        normalizeCategoryValue(product.subcategory) !==
          normalizeCategoryValue(filters.subcategory)
      ) {
        return false;
      }
      if (
        filters.brand &&
        normalizeCategoryValue(product.brand) !==
          normalizeCategoryValue(filters.brand)
      ) {
        return false;
      }
    }

    if (!searchTerm) return true;
    const searchableText = [
      product.name,
      product.description,
      product.category,
      product.audience,
      product.subcategory,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return searchableText.includes(searchTerm);
  });

  const heading = title || (searchTerm
    ? `Search results for "${searchParams.get("search")}"`
    : filters.subcategory
      ? formatCategoryLabel(filters.subcategory)
      : filters.audience
        ? `${formatCategoryLabel(filters.audience)}'s ${formatCategoryLabel(
            filters.category
          )}`
        : filters.category
          ? formatCategoryLabel(filters.category)
          : "Featured products");

  return (
    <section id="products" className="py-5 bg-light">
      <div className="container">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">{heading}</h2>
          <p className="lead text-muted">
            {visibleProducts.length
              ? `Explore ${visibleProducts.length} ${
                  visibleProducts.length === 1 ? "product" : "products"
                } selected for you.`
              : "New products are being added. Try another category or search."}
          </p>
        </div>

        <div className="product-grid">
          {visibleProducts.length > 0 ? (
            visibleProducts.map((product) => (
              <div
                key={product.id}
                className="product-card bg-white shadow-sm"
              >
                <div className="product-image-wrapper overflow-hidden">
                  <img
                    src={product.images?.[0] || product.image}
                    alt={product.name}
                    className="product-image w-100"
                  />
                </div>

                <div className="p-3 d-flex flex-column flex-grow-1">
                  {product.brand && (
                    <p className="text-muted text-uppercase small mb-1">
                      {product.brand}
                    </p>
                  )}
                  <h5 className="fw-bold mb-2 text-truncate" title={product.name}>
                    {product.name}
                  </h5>
                  <p className="product-description text-muted flex-grow-1 mb-3">
                    {product.description
                      ? `${product.description.substring(0, 80)}${
                          product.description.length > 80 ? "..." : ""
                        }`
                      : "No description available"}
                  </p>

                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="h5 text-primary fw-bold">
                      {formatCurrency(product.price)}
                    </span>
                    {product.stock === 0 && (
                      <small className="fw-semibold text-danger">
                        Out of stock
                      </small>
                    )}
                  </div>

                  <div className="d-flex align-items-center gap-2 mb-3">
                    <StarRating
                      value={
                        product.rating_count
                          ? Math.round(product.average_rating)
                          : 0
                      }
                      label={
                        product.rating_count
                          ? `Rated ${Number(product.average_rating).toFixed(
                              1
                            )} out of 5 stars`
                          : "No ratings yet"
                      }
                    />
                    <small className="text-muted">
                      {product.rating_count
                        ? `${Number(product.average_rating).toFixed(1)} (${
                            product.rating_count
                          })`
                        : "No ratings yet"}
                    </small>
                  </div>

                  <Link
                    to={`/product/${product.id}`}
                    className={`btn btn-primary rounded-pill w-100 ${
                      product.stock === 0 ? "disabled" : ""
                    }`}
                    aria-disabled={product.stock === 0}
                    tabIndex={product.stock === 0 ? -1 : undefined}
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="col-12 py-4 text-center">
              <p className="text-muted mb-0">
                No products match this selection yet.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Products;
