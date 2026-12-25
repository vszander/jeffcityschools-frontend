import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import DragonBall from "./pages/DragonBall";
import Authentication from "./pages/Authentication";
import "./App.css";

export default function App() {
  const [route, setRoute] = useState({ hash: window.location.hash, pathname: window.location.pathname });

  useEffect(() => {
    const syncRoute = () => setRoute({ hash: window.location.hash, pathname: window.location.pathname });
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
    };
  }, []);

  const isAuth = route.hash.startsWith("#/auth") || route.pathname === "/auth";
  const isDragonBall = route.hash.startsWith("#/dragonball");
  if (isAuth) return <Authentication />;
  return <><Navbar />{isDragonBall ? <DragonBall /> : <Home />}</>;
}
