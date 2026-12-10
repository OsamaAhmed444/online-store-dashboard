import api from "./axios";

export const getOrders = () => {
  return api.get("/admin/dashboard");
};

export const getCarts = () => {
  return api.get("/admin/carts");
};

export const getOrdersAdmin = () => {
  return api.get("/admin/orders");
};

export const getOrder = (id) => {
  return api.get(`/admin/orders/${id}`);
};

export const orderStatus = (id, status) => {
  return api.patch(`/admin/orders/${id}/status`, {
    status,
  });
};
