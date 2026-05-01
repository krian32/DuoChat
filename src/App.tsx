import React from "react";
import { AuthProvider, useAuth } from "./components/AuthProvider";
import { Login } from "./components/Login";
import { Chat } from "./components/Chat";
import { APIProvider } from "@vis.gl/react-google-maps";

const AppContent = () => {
  const { user } = useAuth();
  return user ? <Chat /> : <Login />;
};

export default function App() {
  // Use a default API key or ask the user to provide one if none is in env
  // Note: the map component will show a warning if key is missing or invalid.
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

  return (
    <AuthProvider>
      <APIProvider apiKey={mapsApiKey}>
        <AppContent />
      </APIProvider>
    </AuthProvider>
  );
}
