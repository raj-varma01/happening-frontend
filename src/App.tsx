import { Toaster } from "react-hot-toast";
import { AppRoutes } from "./routes/AppRoutes";

function App() {
  return (
    <>
      <AppRoutes />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            border: "1px solid #e5e7eb",
            borderRadius: "0.375rem",
            color: "#1f2937",
          },
          error: {
            duration: 4000,
          },
        }}
      />
    </>
  );
}

export default App
