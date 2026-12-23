import { RouterProvider } from "react-router";
import { AuthProvider } from "./context/AuthProvider";
import { router } from "./router";
import "./App.css";

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
