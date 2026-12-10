import api from "./axios";

export const getWishlists = () => {
    return api.get("/admin/wishlists")
};

export const getWishlistsStats = () => {
    return api.get("/admin/wishlists/stats");
};
