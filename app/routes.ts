import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("books", "routes/books.tsx"),
  route("users", "routes/users.tsx"),
  route("borrowings", "routes/borrowings.tsx"),
] satisfies RouteConfig;
