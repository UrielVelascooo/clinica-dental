// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation } from "react-router-dom"; 
import { AuthProvider, useAuth } from "./context/AuthContext"; 
import { CartProvider, useCart } from "./context/CartContext"; 
import { useEffect, useState } from "react";

// Componentes del Layout General y Secciones básicas
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Services from "./components/Services";
import Nosotros from "./components/Dentists";
import Gallery from "./components/Gallery";
import Appointment from "./components/Appointment"; 
import Contact from "./components/Contact";
import Login from "./components/Login";
import Whatsapp from "./components/Whatsapp";
import Footer from "./components/Footer";
import ScrollToSection from "./components/ScrollToSection";
import ServiceDetail from "./components/ServiceDetail";
import MyAppointments from "./pages/MyAppointments";
import MyOrders from "./pages/MyOrders"; 
import AdminDashboard from "./pages/AdminDashboard"; 

// Componentes de la Tienda y Checkout Independiente
import Tienda from "./components/Tienda";
import Checkout from "./components/Checkout"; 

/**
 * Componente Auxiliar: Control de Scroll al cambiar de ruta
 */
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

/**
 * Componente Auxiliar: Endpoint de Salud (Health Check)
 * Devuelve el JSON requerido para la evidencia de la Fase 1
 */
function HealthCheck() {
  const responseData = {
    status: "online",
    message: "Servidor Arriba",
    server_time: new Date().toISOString()
  };

  return (
    <div style={{ padding: "40px", fontFamily: "monospace", backgroundColor: "#0d1117", color: "#58a6ff", minHeight: "100vh" }}>
      <pre style={{ fontSize: "1.1rem" }}>
        {JSON.stringify(responseData, null, 2)}
      </pre>
    </div>
  );
}

/**
 * Componente Vista de Desglose del Carrito (Adaptativo y Limpio)
 */
function VistaCarrito() {
  const { cart, addToCart, removeFromCart, clearCart, getCartTotal } = useCart();
  const { user } = useAuth(); 
  const navigate = useNavigate(); 
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (cart.length === 0) {
    return (
      <div style={{ padding: isMobile ? "120px 20px 80px" : "160px 40px 100px", maxWidth: "800px", margin: "0 auto", textAlign: 'center', boxSizing: "border-box" }}>
        <h1 style={{ color: "#4c1d39", fontSize: isMobile ? "2rem" : "2.5rem", fontWeight: "900" }}>Tu Carrito está vacío</h1>
        <p style={{ color: "#666", marginTop: "15px", marginBottom: "30px" }}>Parece que aún no has agregado productos del catálogo.</p>
        <Link to="/tienda" style={{ backgroundColor: "#ec4899", color: "white", padding: "12px 30px", borderRadius: "50px", textDecoration: "none", fontWeight: "700", display: "inline-block" }}>
          Ir a la Tienda
        </Link>
      </div>
    );
  }

  const handleProcederAlPago = () => {
    if (!user) {
      alert("Para proceder con tu compra de forma segura, por favor inicia sesión o crea una cuenta.");
      navigate("/login");
    } else {
      navigate("/checkout");
    }
  };

  return (
    <div style={{ padding: isMobile ? "100px 16px 60px" : "140px 20px 80px", maxWidth: "1000px", margin: "0 auto", boxSizing: "border-box" }}>
      <h1 style={{ color: "#4c1d39", fontSize: isMobile ? "1.8rem" : "2.3rem", fontWeight: "900", marginBottom: isMobile ? "25px" : "40px" }}> Tu Carrito de Compras </h1>
      
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {cart.map((item) => (
          <div key={item.id} style={{ 
            display: "flex", 
            flexDirection: isMobile ? "column" : "row",
            alignItems: isMobile ? "stretch" : "center", 
            justifyContent: "space-between", 
            backgroundColor: "white", 
            padding: isMobile ? "16px" : "20px", 
            borderRadius: "20px", 
            border: "1px solid #f1d2e6", 
            boxShadow: "0 4px 15px rgba(0,0,0,0.02)",
            gap: isMobile ? "15px" : "0px",
            boxSizing: "border-box"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              <img 
                src={item.image || item.img || "https://via.placeholder.com/150"} 
                alt={item.name} 
                style={{ width: isMobile ? "60px" : "70px", height: isMobile ? "60px" : "70px", borderRadius: "12px", objectFit: "cover" }} 
              />
              <div>
                <h3 style={{ color: "#4c1d39", fontSize: "1.1rem", margin: "0 0 5px 0", fontWeight: "800" }}>{item.name}</h3>
                <p style={{ color: "#ec4899", fontWeight: "700", margin: 0 }}>${item.price}.00 c/u</p>
              </div>
            </div>

            <div style={{ 
              display: "flex", 
              alignItems: "center", 
              justifyContent: isMobile ? "space-between" : "center",
              gap: "15px", 
              backgroundColor: "#fff7fb", 
              padding: "8px 16px", 
              borderRadius: "50px", 
              border: "1px solid #f5d7e5" 
            }}>
              <button 
                onClick={() => removeFromCart(item.id)} 
                style={{ 
                  background: "none", 
                  border: "none", 
                  color: item.quantity > 1 ? "#7c2d12" : "#f9a8d4", 
                  fontWeight: "bold", 
                  cursor: item.quantity > 1 ? "pointer" : "not-allowed", 
                  fontSize: "1.2rem", 
                  padding: "0 10px" 
                }}
                disabled={item.quantity <= 1}
              >
                -
              </button>
              
              <span style={{ fontWeight: "800", color: "#4c1d39", minWidth: "20px", textAlign: "center" }}>{item.quantity}</span>
              
              <button onClick={() => addToCart(item)} style={{ background: "none", border: "none", color: "#be185d", fontWeight: "bold", cursor: "pointer", fontSize: "1.2rem", padding: "0 10px" }}>+</button>
            </div>

            <div style={{ textAlign: isMobile ? "left" : "right", display: "flex", flexDirection: isMobile ? "row-reverse" : "column", justifyContent: isMobile ? "space-between" : "center", alignItems: isMobile ? "center" : "flex-end" }}>
              <p style={{ fontSize: "1.2rem", fontWeight: "900", color: "#4c1d39", margin: "0" }}>${item.price * item.quantity}.00</p>
              <button onClick={() => removeFromCart(item.id, true)} style={{ background: "none", border: "none", color: "#e11d48", fontSize: "0.85rem", fontWeight: "700", cursor: "pointer", textDecoration: "underline", padding: 0 }}>Eliminar</button>
            </div>
          </div>
        ))}

        <div style={{ 
          marginTop: "20px", 
          padding: isMobile ? "20px" : "30px", 
          backgroundColor: "#fff7fb", 
          borderRadius: "24px", 
          border: "1px solid #f5d7e5", 
          display: "flex", 
          flexDirection: isMobile ? "column-reverse" : "row",
          justifyContent: "space-between", 
          alignItems: isMobile ? "stretch" : "center",
          gap: isMobile ? "25px" : "0px",
          boxSizing: "border-box"
        }}>
          <button onClick={clearCart} style={{ backgroundColor: "transparent", color: "#7c2d12", border: "1px solid #f9a8d4", padding: "12px 20px", borderRadius: "50px", fontWeight: "700", cursor: "pointer" }}>
            Vaciar Carrito
          </button>
          
          <div style={{ textAlign: isMobile ? "center" : "right" }}>
            <h3 style={{ margin: "0 0 10px 0", color: "#7c2d12", fontSize: "1.1rem" }}>Total Estimado:</h3>
            <span style={{ fontSize: "2.2rem", fontWeight: "900", color: "#4c1d39", display: "block", marginBottom: "15px" }}>${getCartTotal()}.00</span>
            
            <button 
              onClick={handleProcederAlPago} 
              style={{ backgroundColor: "#ec4899", color: "white", border: "none", display: "block", width: isMobile ? "100%" : "auto", padding: "14px 40px", borderRadius: "50px", fontWeight: "800", fontSize: "1rem", cursor: "pointer", boxShadow: "0 4px 15px rgba(236, 72, 153, 0.3)", transition: "all 0.2s ease" }}
              onMouseEnter={(e) => e.currentTarget.style.background = "#f472b6"}
              onMouseLeave={(e) => e.currentTarget.style.background = "#ec4899"}
            >
              Proceder al Pago
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const layoutStyle = {
  width: "92%",
  maxWidth: "1300px",
  margin: "0 auto",
};

/**
 * Componente Home
 */
function Home() {
  return (
    <>
      <section id="inicio">
        <Hero />
      </section>
      
      <div style={layoutStyle}>
        <section id="Nosotros" style={{ padding: "80px 0" }}>
          <Nosotros />
        </section> 
        
        <section id="servicios" style={{ padding: "80px 0" }}>
          <Services />
        </section>
        
        <section id="galeria" style={{ padding: "80px 0" }}>
          <Gallery />
        </section>
        
        <section id="citas" style={{ padding: "80px 0" }}>
          <Appointment />
        </section>
        
        <section id="contacto" style={{ padding: "100px 0" }}>
          <Contact />
        </section>
      </div>
      
      <div style={{ height: "10vh" }}></div>
    </>
  );
}

/**
 * Enrutador Principal del Sistema
 */
function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <ScrollToTop />
          <ScrollToSection />
          
          <Navbar />
          
          <Routes>
            <Route path="/" element={<Home />} />
            {/* Ruta para simular el Health Check del servidor */}
            <Route path="/health" element={<HealthCheck />} />
            
            <Route path="/servicios/:id" element={<ServiceDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/mis-citas" element={<MyAppointments />} />
            <Route path="/mis-compras" element={<MyOrders />} />
            
            {/* Ruta del Panel de Administración Avanzado */}
            <Route path="/admin" element={<AdminDashboard />} />
            
            {/* Rutas comerciales */}
            <Route path="/tienda" element={<Tienda />} />
            <Route path="/carrito" element={<VistaCarrito />} />
            <Route path="/checkout" element={<Checkout />} />
          </Routes>
          
          <Whatsapp />
          <Footer />
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;