import { useReducer } from "react";
import CartContext from "../context/CartContext";
import {
  getGuestCartState,
  readGuestCart,
  saveGuestCart,
} from "../api/cart";

const cartReducer = (state, action) => {
  switch (action?.type) {
    case "START_LOADING":
      return { ...state, loading: true };
    case "SET_CART":
      return {
        ...state,
        items: action?.payload?.items,
        subtotal: action?.payload?.subtotal,
        total: action?.payload?.total,
        itemCount: action?.payload?.itemCount,
        loading: false,
      };
    case "ADD_GUEST_ITEM": {
      const { item } = action.payload;
      const existingItem = state.items.find(
        (cartItem) =>
          cartItem.product === item.product &&
          cartItem.size === item.size &&
          cartItem.color === item.color
      );
      const items = existingItem
        ? state.items.map((cartItem) =>
            cartItem.id === existingItem.id
              ? { ...cartItem, quantity: cartItem.quantity + item.quantity }
              : cartItem
          )
        : [...state.items, item];
      return saveGuestCart(items);
    }
    case "UPDATE_GUEST_ITEM": {
      const { itemId, quantity } = action.payload;
      const items =
        quantity > 0
          ? state.items.map((item) =>
              item.id === itemId ? { ...item, quantity } : item
            )
          : state.items.filter((item) => item.id !== itemId);
      return saveGuestCart(items);
    }
    case "STOP_LOADING":
      return { ...state, loading: false };
    default:
      return state;
  }
};

const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(
    cartReducer,
    null,
    () => getGuestCartState(readGuestCart())
  );

  return (
    <CartContext.Provider value={{ state, dispatch }}>
      {children}
    </CartContext.Provider>
  );
};
export default CartProvider;
