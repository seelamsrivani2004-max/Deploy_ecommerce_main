export const GUEST_CART_KEY = "guestCart";

export const readGuestCart = () => {
  const savedCart = localStorage.getItem(GUEST_CART_KEY);
  if (!savedCart) return [];

  try {
    const items = JSON.parse(savedCart);
    return Array.isArray(items) ? items : [];
  } catch (error) {
    console.error("Could not read the saved guest cart:", error);
    localStorage.removeItem(GUEST_CART_KEY);
    return [];
  }
};

export const saveGuestCart = (items) => {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  return getGuestCartState(items);
};

export const getGuestCartState = (items) => {
  const subtotal = items.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );
  const tax = items.reduce(
    (total, item) =>
      total +
      (Number(item.price) * item.quantity * Number(item.tax_percent || 0)) / 100,
    0
  );

  return {
    items,
    subtotal: subtotal.toFixed(2),
    total: (subtotal + tax).toFixed(2),
    itemCount: items.length,
    loading: false,
  };
};

export const mergeGuestCart = async (api, accessToken) => {
  const guestItems = readGuestCart();
  const requestConfig = {
    headers: { Authorization: `Bearer ${accessToken}` },
  };
  const response = guestItems.length
    ? await api.post(
        "/cart/merge/",
        {
          items: guestItems.map((item) => ({
            product_id: item.product,
            quantity: item.quantity,
            size: item.size || "",
            color: item.color || "",
          })),
        },
        requestConfig
      )
    : await api.get("/cart/", requestConfig);

  localStorage.removeItem(GUEST_CART_KEY);
  return response.data;
};
