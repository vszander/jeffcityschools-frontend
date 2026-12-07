import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import DragonBall from "./pages/DragonBall";
import "./App.css";

export default function App() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const isDragonBall = hash.startsWith("#/dragonball");
  return (
    <>
      <Navbar />
      {isDragonBall ? <DragonBall /> : <Home />}
    </>
  );
}
