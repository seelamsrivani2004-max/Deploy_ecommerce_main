import { LogOut, Search, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useCart } from "../context/CartContext";
import useAuth from "../hooks/useAuth";
import { useAxios } from "../hooks/useAxios";

const Header = () => {
  const [profile, setProfile] = useState(null);
  const [searchText, setSearchText] = useState("");
  const { state, dispatch } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchValue = searchParams.get("search") || "";
  const { auth, setAuth } = useAuth();
  const accessToken = auth?.accessToken;
  const { api } = useAxios();

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    setSearchText(searchValue);
  }, [searchValue]);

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
    navigate(
      query
        ? `/?search=${encodeURIComponent(query)}#products`
        : "/#products"
    );
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white shadow-sm sticky-top site-navbar">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <img
            src="/download (1).jpg"
            alt=""
            className="navbar-brand-icon me-2"
          />
          ClickMart
        </Link>
        <form className="navbar-search" role="search" onSubmit={handleSearch}>
          <div className="input-group">
            <input
              type="search"
              className="form-control"
              aria-label="Search products"
              placeholder="Search products, brands and more"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary px-3"
              aria-label="Search"
            >
              <Search size={19} />
            </button>
          </div>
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
