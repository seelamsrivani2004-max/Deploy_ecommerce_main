import { LogOut, Search, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { api as publicApi } from "../api";
import { useCart } from "../context/CartContext";
import {
  normalizeCategoryValue,
  productCategories,
} from "../data/categories";
import useAuth from "../hooks/useAuth";
import { useAxios } from "../hooks/useAxios";

const getSearchSuggestions = (query, products) => {
  const normalizedQuery = normalizeCategoryValue(query);
  if (!normalizedQuery) return [];

  const categorySuggestions = productCategories.flatMap((category) => {
    const suggestions = [];
    if (
      [category.label, category.id].some((value) =>
        normalizeCategoryValue(value).includes(normalizedQuery)
      )
    ) {
      suggestions.push({
        type: "category",
        label: category.label,
        to: `/category/${category.id}`,
      });
    }

    category.audiences?.forEach((audience) => {
      if (
        normalizeCategoryValue(audience.label).includes(normalizedQuery)
      ) {
        suggestions.push({
          type: "category",
          label: `${audience.label}'s ${category.label}`,
          to: `/category/${category.id}/${audience.id}`,
        });
      }

      audience.subcategories.forEach(([id, label]) => {
        if (normalizeCategoryValue(label).includes(normalizedQuery)) {
          suggestions.push({
            type: "category",
            label: `${label} - ${audience.label}'s ${category.label}`,
            to: `/category/${category.id}/${audience.id}/${id}`,
          });
        }
      });
    });

    category.subcategories?.forEach(([id, label]) => {
      if (normalizeCategoryValue(label).includes(normalizedQuery)) {
        suggestions.push({
          type: "category",
          label: `${label} - ${category.label}`,
          to: `/category/${category.id}/${id}`,
        });
      }
    });

    return suggestions;
  });

  const productSuggestions = products
    .filter((product) =>
      [product.name, product.brand, product.description]
        .filter(Boolean)
        .some((value) =>
          normalizeCategoryValue(value).includes(normalizedQuery)
        )
    )
    .sort((left, right) => {
      const leftStartsWithQuery = normalizeCategoryValue(left.name).startsWith(
        normalizedQuery
      );
      const rightStartsWithQuery = normalizeCategoryValue(right.name).startsWith(
        normalizedQuery
      );
      return Number(rightStartsWithQuery) - Number(leftStartsWithQuery);
    })
    .slice(0, 4)
    .map((product) => ({
      type: "product",
      label: product.name,
      to: `/product/${product.id}`,
    }));

  return [
    ...categorySuggestions.slice(0, 3),
    ...productSuggestions,
    {
      type: "search",
      label: `Search for "${query.trim()}"`,
      to: `/?search=${encodeURIComponent(query.trim())}#products`,
    },
  ];
};

const Header = () => {
  const [profile, setProfile] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const { state, dispatch } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchValue = searchParams.get("search") || "";
  const { auth, setAuth } = useAuth();
  const accessToken = auth?.accessToken;
  const { api } = useAxios();
  const suggestions = getSearchSuggestions(searchText, catalogProducts);

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    setSearchText(searchValue);
  }, [searchValue]);

  useEffect(() => {
    let active = true;
    const fetchCatalogProducts = async () => {
      try {
        const response = await publicApi.get("/products/");
        const products = Array.isArray(response.data)
          ? response.data
          : response.data?.results;
        if (!Array.isArray(products)) {
          throw new Error("Unexpected product response from the API.");
        }
        if (active) setCatalogProducts(products);
      } catch (error) {
        console.error("Could not load products for search suggestions:", error);
      }
    };

    fetchCatalogProducts();
    return () => {
      active = false;
    };
  }, []);

  const fetchProfile = useCallback(async () => {
    if (!accessToken) {
      setProfile(null);
      return;
    }

    try {
      const response = await api.get("/profile/");
      setProfile(response?.data);
    } catch (error) {
      console.error("Failed to fetch profile:", error);
    }
  }, [accessToken, api]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    window.addEventListener("profile-updated", fetchProfile);
    return () => window.removeEventListener("profile-updated", fetchProfile);
  }, [fetchProfile]);

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");

    setAuth({});
    setProfile(null);
    dispatch({
      type: "SET_CART",
      payload: {
        items: [],
        subtotal: 0,
        total: 0,
        itemCount: 0,
      },
    });

    navigate("/");
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchText.trim();
    if (!query) {
      navigate("/#products");
      setSuggestionsOpen(false);
      return;
    }

    const exactCategory = suggestions.find(
      (suggestion) =>
        suggestion.type === "category" &&
        normalizeCategoryValue(suggestion.label.split(" - ")[0]) ===
          normalizeCategoryValue(query)
    );
    navigate(
      exactCategory?.to ||
        `/?search=${encodeURIComponent(query)}#products`
    );
    setSuggestionsOpen(false);
  };

  const selectSuggestion = (suggestion) => {
    navigate(suggestion.to);
    setSearchText(
      suggestion.type === "search" ? searchText : suggestion.label
    );
    setSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      setSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    } else if (event.key === "ArrowDown" && suggestions.length) {
      event.preventDefault();
      setSuggestionsOpen(true);
      setActiveSuggestionIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length) {
      event.preventDefault();
      setSuggestionsOpen(true);
      setActiveSuggestionIndex(
        (index) => (index <= 0 ? suggestions.length - 1 : index - 1)
      );
    } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      event.preventDefault();
      selectSuggestion(suggestions[activeSuggestionIndex]);
    }
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white shadow-sm sticky-top site-navbar">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <img
            src="/fab.jpeg"
            alt=""
            className="navbar-brand-icon me-2"
          />
          ClickMart
        </Link>
        <form
          className="navbar-search"
          role="search"
          onSubmit={handleSearch}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setSuggestionsOpen(false);
            }
          }}
        >
          <div className="input-group">
            <input
              type="search"
              className="form-control"
              aria-label="Search products"
              aria-autocomplete="list"
              aria-controls="navbar-search-suggestions"
              aria-expanded={suggestionsOpen && searchText.trim().length > 0}
              role="combobox"
              placeholder="Search products, brands and more"
              value={searchText}
              onFocus={() => setSuggestionsOpen(true)}
              onKeyDown={handleSearchKeyDown}
              onChange={(event) => {
                setSearchText(event.target.value);
                setActiveSuggestionIndex(-1);
                setSuggestionsOpen(true);
              }}
            />
            <button
              type="submit"
              className="btn btn-primary px-3"
              aria-label="Search"
            >
              <Search size={19} />
            </button>
          </div>
          {suggestionsOpen && searchText.trim() && (
            <div
              id="navbar-search-suggestions"
              className="search-suggestions"
              role="listbox"
              aria-label="Search suggestions"
            >
              {suggestions.map((suggestion, index) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={index === activeSuggestionIndex}
                  className={`search-suggestion ${
                    index === activeSuggestionIndex ? "active" : ""
                  }`}
                  key={`${suggestion.type}-${suggestion.to}`}
                  onMouseEnter={() => setActiveSuggestionIndex(index)}
                  onClick={() => selectSuggestion(suggestion)}
                >
                  <Search size={16} aria-hidden="true" />
                  <span>{suggestion.label}</span>
                  {suggestion.type !== "search" && (
                    <small>
                      {suggestion.type === "product" ? "Product" : "Category"}
                    </small>
                  )}
                </button>
              ))}
            </div>
          )}
        </form>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto align-items-center">
            <li className="nav-item">
              <Link
                className={`nav-link ${
                  isActive("/") ? "text-primary fw-semibold" : ""
                }`}
                to="/"
              >
                Home
              </Link>
            </li>
            <li className="nav-item position-relative">
              <Link
                className={`nav-link mx-2 ${
                  isActive("/cart") ? "text-primary fw-semibold" : ""
                }`}
                to="/cart"
              >
                <i className="bi bi-cart3"></i> Cart
                {state?.itemCount > 0 && (
                  <span className="badge bg-danger position-absolute top-0 start-100 translate-middle">
                    {state?.itemCount}
                  </span>
                )}
              </Link>
            </li>
            {!accessToken ? (
              <li className="nav-item d-flex gap-2 ms-3">
                <Link className="btn btn-outline-primary btn-sm" to="/login">
                  Login
                </Link>
                <Link className="btn btn-primary btn-sm" to="/signup">
                  Sign Up
                </Link>
              </li>
            ) : (
              <>
                <li className="nav-item ms-lg-3">
                  <span className="nav-link">
                    <User size={18} className="me-1" />
                    {profile?.username}
                  </span>
                </li>
                <li className="nav-item ms-lg-2">
                  <Link
                    className="btn btn-outline-primary btn-sm"
                    to="/dashboard"
                  >
                    Dashboard
                  </Link>
                </li>
                <li className="nav-item ms-lg-2">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleLogout}
                  >
                    <LogOut size={15} className="me-1" />
                    Logout
                  </button>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Header;
