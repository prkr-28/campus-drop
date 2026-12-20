// Allow only public menu fields in the app, never OAuth or address information.
const string = (x) =>
  ["string", "number"].includes(typeof x) ? String(x).slice(0, 140) : "";
function menuRows(value) {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap(menuRows);
  if (
    value.name &&
    (value.price !== undefined ||
      value.menu_item_id ||
      value.menuItemId ||
      value.defaultPrice !== undefined)
  )
    return [value];
  return [
    "items",
    "categories",
    "subcategories",
    "subCategories",
    "dishes",
    "menuItems",
    "menu",
    "nestedCategories",
  ].flatMap((k) => menuRows(value[k]));
}
export function normalise(result, tool) {
  let raw = result.structuredContent;
  const text = result.content?.find((c) => c.type === "text")?.text || "";
  if (!raw || !Object.keys(raw).length) {
    try {
      raw = JSON.parse(text);
    } catch {
      raw = {};
    }
  }
  const data = raw.data ?? raw;
  const failed =
    result.isError || raw.success === false || data.success === false;

  if (failed && String(raw.error || "").includes("addressId"))
    return {
      live: false,
      items: [],
      reason:
        "This menu needs a saved address. Use the Dishes tab for campus search.",
    };
  if (failed)
    return {
      live: false,
      items: [],
      reason: "Swiggy could not complete this search.",
      code: string(raw.error?.code || data.error?.code).replace(/[^A-Z_]/g, ""),
    };
  const groups = data.restaurants || data.results || data.data?.restaurants;
  const restaurant = string(data.restaurant?.name);
  const source =
    tool === "search_restaurants"
      ? groups
      : tool === "get_restaurant_menu"
        ? menuRows(data.categories || data.menu || data.items)
        : data.items || data.dishes || data.menuItems || data.data?.items;
  if (!Array.isArray(source) || (!Object.keys(raw).length && !source.length))
    return {
      live: false,
      items: [],
      reason: "No supported menu payload received.",
    };
  const items = source
    .map((item) => {
      const i = item.info ?? item;
      return tool === "search_restaurants"
        ? {
            id: string(i.id ?? i.restaurantId),
            shop: string(i.name ?? i.restaurantName),
            detail: string(
              i.areaName || i.cuisines?.join?.(", ") || i.slaString,
            ),
          }
        : {
            dish: string(i.name ?? i.dishName),
            id: string(
              i.restaurant_id ?? i.restaurantId ?? data.restaurant?.id,
            ),
            shop: string(i.restaurant_name ?? i.restaurantName ?? restaurant),
            veg: i.isVeg === true,
          };
    })
    .filter((x) => (tool === "search_restaurants" ? x.shop && x.id : x.dish));
  return { live: true, items: items.slice(0, 25), restaurant };
}
