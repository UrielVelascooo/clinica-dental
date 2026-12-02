import { useEffect } from "react";
import { useLocation } from "react-router-dom";

function ScrollToSection() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) return;

    const id = hash.replace("#", "");
    let intentos = 0;

    const desplazar = () => {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (intentos < 30) {
        intentos += 1;
        window.setTimeout(desplazar, 50);
      }
    };

    window.setTimeout(desplazar, 100);
  }, [pathname, hash]);

  return null;
}

export default ScrollToSection;