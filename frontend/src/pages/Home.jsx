import { useCallback, useEffect } from "react";
import CategoryBrowser from "../components/CategoryBrowser";
import { useCart } from "../context/CartContext";
import useAuth from "../hooks/useAuth";
import { useAxios } from "../hooks/useAxios";
import Hero from "./Hero";
import Products from "./Products";

export const Home = () => {
  const { dispatch } = useCart();
  const { auth } = useAuth();
  const accessToken = auth?.accessToken;

  const { api } = useAxios();

  const fetchCartData = useCallback(async () => {
    if (!accessToken) return;
    dispatch({ type: "START_LOADING" });
    try {
      const response = await api.get("/cart/");
      dispatch({
        type: "SET_CART",
        payload: {
          items: response.data.items,
          subtotal: response.data.subtotal || 0,
          total: parseFloat(response.data.grand_total) || 0,
          itemCount: response?.data?.items?.length || 0,
        },
      });
    } catch (err) {
      console.error("Fetch error", err);
      dispatch({ type: "STOP_LOADING" });
    }
  }, [accessToken, api, dispatch]);

  useEffect(() => {
    fetchCartData();
  }, [fetchCartData]);
  return (
    <>
      <Hero />
      <CategoryBrowser />
      <Products />
    </>
  );
};
