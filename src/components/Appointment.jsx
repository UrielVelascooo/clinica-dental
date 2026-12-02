import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom"; 
import { db } from "../firebaseConfig"; 
import { collection, addDoc, getDocs } from "firebase/firestore"; 
import { useAuth } from "../context/AuthContext"; 

const DURACIONES_SERVICIO = {
  "Consulta y diagnóstico general": 30,
  "Limpieza y profilaxis dental": 45,
  "Tratamientos de restauración": 60,
  "Ortodoncia": 60,
  "Endodoncia": 90,
  "Periodoncia": 60,
  "Odontopediatría": 30,
  "Estética dental": 60,
  "Cirugía oral": 90
};

const HORA_APERTURA = 9 * 60;
const HORA_CIERRE = 18 * 60;

const convertirHoraAMinutos = (hora) => {
  if (!hora || typeof hora !== "string") return null;
  const [horas, minutos] = hora.split(":").map(Number);
  return Number.isNaN(horas) || Number.isNaN(minutos) ? null : horas * 60 + minutos;
};

const convertirMinutosAHora = (minutos) => {
  const horas = String(Math.floor(minutos / 60)).padStart(2, "0");
  const restante = String(minutos % 60).padStart(2, "0");
  return `${horas}:${restante}`;
};

const obtenerFechaLocal = (fecha) => {
  const año = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${año}-${mes}-${dia}`;
};

function Appointment() {
  const { user } = useAuth(); 
  const navigate = useNavigate(); 
  const location = useLocation();
  const [form, setForm] = useState({ nombre: "", telefono: "", servicio: "", fecha: "", hora: "" });
  const [viewDate, setViewDate] = useState(new Date()); 
  const [selectedDate, setSelectedDate] = useState(null); 
  const [loading, setLoading] = useState(false); 
  const [showSuccessModal, setShowSuccessModal] = useState(false); 
  const [citasRegistradas, setCitasRegistradas] = useState([]);
  
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const servicios = Object.keys(DURACIONES_SERVICIO);

  const duracionSeleccionada = DURACIONES_SERVICIO[form.servicio] || 30;

  const hayConflicto = (fecha, horaInicio, duracion) => {
    const inicioNuevo = convertirHoraAMinutos(horaInicio);
    const finNuevo = inicioNuevo + duracion;

    return citasRegistradas.some((cita) => {
      if ((cita.fecha || cita.date) !== fecha || ["cancelada"].includes((cita.estado || cita.status || "").toLowerCase())) return false;

      const horaExistente = cita.hora || cita.time;
      if (!horaExistente) return true;

      const inicioExistente = convertirHoraAMinutos(horaExistente);
      const duracionExistente = Number(cita.duracionMinutos) || DURACIONES_SERVICIO[cita.servicio] || 30;
      const finExistente = inicioExistente + duracionExistente;
      return inicioNuevo < finExistente && finNuevo > inicioExistente;
    });
  };

  const obtenerHorasDisponibles = (fechaParam = null) => {
    if (!form.servicio) return [];

    const fecha = fechaParam || (selectedDate ? obtenerFechaLocal(selectedDate) : null);
    if (!fecha) return [];

    const horas = [];

    for (let minutos = HORA_APERTURA; minutos + duracionSeleccionada <= HORA_CIERRE; minutos += 30) {
      const hora = convertirMinutosAHora(minutos);
      if (!hayConflicto(fecha, hora, duracionSeleccionada)) horas.push(hora);
    }

    return horas;
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);

    const fetchOccupiedDates = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "citas"));
        setCitasRegistradas(querySnapshot.docs.map(doc => doc.data()));
      } catch (error) {
        console.error("Error al cargar disponibilidad:", error);
      }
    };
    fetchOccupiedDates();

    const servicioSeleccionado = location.state?.servicio;
    if (servicioSeleccionado && DURACIONES_SERVICIO[servicioSeleccionado]) {
      setForm(current => ({ ...current, servicio: servicioSeleccionado, hora: "" }));
    }

    return () => window.removeEventListener("resize", handleResize);
  }, [location.state]);

  const renderCalendar = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    for (let i = 0; i < offset; i++) {
      days.push(<div key={`empty-${i}`} style={styles.emptyDay}></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const currentIterDate = new Date(year, month, d);
      const dateString = obtenerFechaLocal(currentIterDate);
      const citasDelDia = citasRegistradas.filter(cita => {
        const fechaCita = cita.fecha || cita.date;
        const estado = (cita.estado || cita.status || "").toLowerCase();
        return fechaCita === dateString && estado !== "cancelada";
      });
      const tieneEspacio = form.servicio && obtenerHorasDisponibles(dateString).length > 0;
      const isOccupied = !tieneEspacio && form.servicio || (citasDelDia.some(cita => !(cita.hora || cita.time)) && !form.servicio);
      const isPast = currentIterDate < new Date().setHours(0,0,0,0);
      const isSelected = selectedDate && selectedDate.getDate() === d && selectedDate.getMonth() === month;

      days.push(
        <div 
          key={d} 
          onClick={() => {
            if (!user) {
              navigate("/login");
              return;
            }
            if (!isOccupied && !isPast) {
              setSelectedDate(currentIterDate);
              setForm({...form, fecha: dateString, hora: ""});
            }
          }}
          style={{
            ...styles.dayCell, 
            ...(isSelected ? styles.dayCellActive : {}),
            ...(isOccupied ? styles.dayOccupied : {}),
            ...(isPast ? styles.dayPast : {})
          }}
        >
          {d}
          {isOccupied && <div style={styles.strike}></div>}
        </div>
      );
    }
    return days;
  };

  const changeMonth = (offset) => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
  };

  const handleBooking = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    
    if (!form.nombre.trim() || !form.telefono.trim() || !form.servicio || !selectedDate || !form.hora) {
      alert("⚠️ Completa todos los campos, selecciona una fecha y elige una hora disponible.");
      return;
    }

    if (hayConflicto(form.fecha, form.hora, duracionSeleccionada)) {
      alert("Ese horario ya fue ocupado. Selecciona otra hora disponible.");
      return;
    }

    setLoading(true);
    try {
      const horaFin = convertirMinutosAHora(convertirHoraAMinutos(form.hora) + duracionSeleccionada);

      await addDoc(collection(db, "citas"), {
        userId: user.uid,
        userEmail: user.email,
        nombrePaciente: form.nombre,
        telefono: form.telefono,
        servicio: form.servicio,
        fecha: form.fecha,
        date: form.fecha,
        hora: form.hora,
        time: form.hora,
        horaFin,
        duracionMinutos: duracionSeleccionada,
        estado: "pendiente",
        status: "pendiente",
        createdAt: new Date().toISOString()
      });

      setLoading(false);
      setShowSuccessModal(true); 
      setTimeout(() => navigate("/mis-citas"), 3000);
    } catch (error) {
      console.error("Error:", error);
      alert("Error al agendar la cita.");
      setLoading(false);
    }
  };

  return (
    <section id="citas" style={{...styles.section, padding: isMobile ? "100px 15px 40px" : "140px 5% 80px"}}>
      {showSuccessModal && (
        <div style={styles.modalOverlay}>
          <div style={{...styles.modalCard, padding: isMobile ? "40px 24px" : "50px 40px"}}>
            <div style={styles.iconContainer}>
              <div style={styles.checkIconBig}>✓</div>
              <div style={styles.pulseEffect}></div>
            </div>
            <h3 style={styles.modalTitle}>¡Todo listo!</h3>
            <p style={styles.modalText}>Tu cita ha sido registrada con éxito en Dental ITIZ.</p>
            <div style={styles.progressWrapper}><div style={styles.progressBar}></div></div>
            <span style={styles.redirectText}>Preparando tu historial...</span>
          </div>
        </div>
      )}

      <div style={{...styles.mainTitleContainer, marginBottom: isMobile ? "30px" : "50px"}}>
        <h2 style={{...styles.mainSectionTitle, fontSize: isMobile ? "2rem" : "3rem"}}>Agendar Cita</h2>
        <div style={styles.titleUnderline}></div>
      </div>

      <div style={{
        ...styles.mainWrapper,
        gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit, minmax(400px, 1fr))",
        borderRadius: isMobile ? "24px" : "40px"
      }}>
        {/* Panel Izquierdo: Calendario */}
        <div style={{...styles.infoPanel, padding: isMobile ? "25px 18px" : "50px"}}>
          <div style={styles.calendarHeader}>
            <span style={styles.topBadge}>Disponibilidad</span>
            <h2 style={{...styles.panelTitle, fontSize: isMobile ? "1.8rem" : "2.4rem"}}>Reserva <br/> <span style={styles.textBlue}>tu espacio dental.</span></h2>
            
            <div style={styles.monthNav}>
              <button onClick={() => changeMonth(-1)} style={styles.navBtn}>←</button>
              <span style={styles.currentMonth}>{viewDate.toLocaleString('es-ES', { month: 'long', year: 'numeric' })}</span>
              <button onClick={() => changeMonth(1)} style={styles.navBtn}>→</button>
            </div>

            <div style={{...styles.calendarBody, padding: isMobile ? "12px" : "20px"}}>
              <div style={styles.weekDays}>
                {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => <span key={d} style={styles.weekDay}>{d}</span>)}
              </div>
              <div style={{...styles.daysGrid, gap: isMobile ? "6px" : "10px"}}>{renderCalendar()}</div>
            </div>

            <div style={styles.legend}>
               <div style={styles.legendItem}><div style={{...styles.dot, backgroundColor: '#f472b6'}}></div> Libre</div>
               <div style={styles.legendItem}><div style={{...styles.dot, backgroundColor: '#ff4d4d'}}></div> Ocupado</div>
            </div>
          </div>
        </div>

        {/* Panel Derecho: Formulario */}
        <div style={{...styles.formPanel, padding: isMobile ? "30px 20px" : "55px"}}>
          <div style={styles.formHeader}>
            <h3 style={{...styles.formTitle, fontSize: isMobile ? "1.5rem" : "1.8rem"}}>Datos de Reserva</h3>
            <p style={styles.formSubtitle}>
              {!user ? "Inicia sesión para elegir un día" : selectedDate ? `Día: ${selectedDate.toLocaleDateString()}${form.hora ? ` · Hora: ${form.hora}` : ""}` : "Selecciona una fecha en el calendario"}
            </p>
          </div>

          <div style={{...styles.formContent, marginTop: isMobile ? "24px" : "35px"}}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Nombre Completo *</label>
              <input type="text" placeholder="Nombre" value={form.nombre} onChange={(e) => setForm({...form, nombre: e.target.value})} style={styles.input} />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>WhatsApp *</label>
              <input type="tel" placeholder="Tu número de contacto" value={form.telefono} onChange={(e) => setForm({...form, telefono: e.target.value})} style={styles.input} />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Tratamiento *</label>
              <select
                value={form.servicio}
                onChange={(e) => setForm({...form, servicio: e.target.value, hora: ""})}
                style={styles.select}
              >
                <option value="">Selecciona el servicio</option>
                {servicios.map((s, i) => <option key={i} value={s}>{s}</option>)}
              </select>
              {form.servicio && (
                <span style={styles.durationText}>⏱ Duración aproximada: {duracionSeleccionada} minutos</span>
              )}
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Fecha *</label>
              <input type="date" value={form.fecha} onChange={(e) => {
                const fechaSeleccionada = new Date(`${e.target.value}T00:00:00`);
                setSelectedDate(fechaSeleccionada);
                setForm({...form, fecha: e.target.value, hora: ""});
              }} style={styles.input} />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Hora disponible *</label>
              <select
                value={form.hora}
                onChange={(e) => setForm({...form, hora: e.target.value})}
                disabled={!selectedDate || !form.servicio}
                style={{...styles.select, opacity: !selectedDate || !form.servicio ? 0.65 : 1}}
              >
                <option value="">
                  {!selectedDate ? "Primero selecciona una fecha" : !form.servicio ? "Primero selecciona un tratamiento" : "Selecciona una hora"}
                </option>
                {obtenerHorasDisponibles().map((hora) => (
                  <option key={hora} value={hora}>{hora} - {convertirMinutosAHora(convertirHoraAMinutos(hora) + duracionSeleccionada)}</option>
                ))}
              </select>
            </div>

            <button 
              onClick={handleBooking} 
              disabled={loading}
              style={{
                ...styles.button, 
                backgroundColor: loading ? "#94a3b8" : "#4c1d39",
                padding: isMobile ? "16px" : "20px",
                fontSize: isMobile ? "15px" : "16px"
              }}
            >
              {loading ? "Procesando..." : user ? "Confirmar Cita" : "Inicia sesión para agendar"}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes modalPop { 0% { transform: scale(0.8); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes progressRun { 0% { width: 0%; } 100% { width: 100%; } }
        @keyframes pulseIn { 0% { transform: scale(1); opacity: 0.5; } 100% { transform: scale(1.5); opacity: 0; } }
      `}</style>
    </section>
  );
}

const styles = {
  section: { backgroundColor: "#fffafc", display: "flex", flexDirection: "column", alignItems: "center", fontFamily: "'Inter', sans-serif" },
  mainTitleContainer: { textAlign: "center" },
  mainSectionTitle: { fontWeight: "900", color: "#4c1d39", margin: 0 },
  titleUnderline: { width: "60px", height: "5px", backgroundColor: "#ec4899", margin: "10px auto 0", borderRadius: "10px" },
  mainWrapper: { width: "100%", maxWidth: "1100px", display: "grid", backgroundColor: "white", overflow: "hidden", boxShadow: "0 40px 100px rgba(76, 29, 57, 0.08)" },
  infoPanel: { backgroundColor: "#4c1d39", color: "white" },
  topBadge: { fontSize: "11px", fontWeight: "700", color: "#f9a8d4", textTransform: "uppercase" },
  panelTitle: { fontWeight: "800", margin: "15px 0", lineHeight: "1.1" },
  textBlue: { color: "#f9a8d4" },
  monthNav: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", background: "rgba(255,255,255,0.05)", padding: "10px 15px", borderRadius: "15px" },
  navBtn: { background: "none", border: "none", color: "#f9a8d4", fontSize: "18px", cursor: "pointer" },
  currentMonth: { fontWeight: "700", textTransform: "capitalize" },
  calendarBody: { background: "rgba(255,255,255,0.03)", borderRadius: "25px", border: "1px solid rgba(255,255,255,0.08)" },
  weekDays: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", textAlign: "center", marginBottom: "15px", opacity: 0.5, fontSize: "12px" },
  daysGrid: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)" },
  dayCell: { aspectRatio: "1/1", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "14px", fontSize: "14px", cursor: "pointer", position: "relative" },
  dayCellActive: { background: "#ec4899", color: "white", fontWeight: "800" },
  dayOccupied: { opacity: 0.4, cursor: "not-allowed", color: "#64748b" },
  dayPast: { opacity: 0.1, cursor: "not-allowed" },
  strike: { position: "absolute", width: "70%", height: "2px", background: "#ff4d4d", transform: "rotate(-45deg)" },
  emptyDay: { aspectRatio: "1/1" },
  legend: { marginTop: "20px", display: "flex", gap: "15px" },
  legendItem: { fontSize: "12px", display: "flex", alignItems: "center", gap: "5px" },
  dot: { width: "8px", height: "8px", borderRadius: "50%" },
  formPanel: { backgroundColor: "white" },
  formTitle: { color: "#4c1d39", fontWeight: "800", margin: 0 },
  formSubtitle: { color: "#64748b", fontSize: "15px", marginTop: "8px" },
  formContent: { display: "flex", flexDirection: "column", gap: "22px" },
  inputGroup: { display: "flex", flexDirection: "column", gap: "8px" },
  label: { fontSize: "12px", fontWeight: "700", color: "#4c1d39", textTransform: "uppercase" },
  input: { padding: "16px", borderRadius: "14px", border: "1px solid #f5d7e5", backgroundColor: "#fff7fb", outline: "none", fontSize: "14px" },
  select: { padding: "16px", borderRadius: "14px", border: "1px solid #f5d7e5", backgroundColor: "#fff7fb", outline: "none", fontSize: "14px" },
  button: { marginTop: "10px", color: "white", borderRadius: "18px", border: "none", fontWeight: "700", cursor: "pointer", transition: "0.3s" },
  modalOverlay: { position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(1, 22, 39, 0.6)", backdropFilter: "blur(12px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 10000 },
  modalCard: { backgroundColor: "white", width: "90%", maxWidth: "420px", borderRadius: "30px", textAlign: "center", boxShadow: "0 30px 70px rgba(0,0,0,0.3)", position: "relative", display: "flex", flexDirection: "column", alignItems: "center" },
  iconContainer: { position: "relative", marginBottom: "25px" },
  checkIconBig: { width: "80px", height: "80px", backgroundColor: "#f472b6", color: "white", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "40px", fontWeight: "900", position: "relative", zIndex: 2 },
  pulseEffect: { position: "absolute", top: 0, left: 0, width: "80px", height: "80px", backgroundColor: "#f472b6", borderRadius: "50%", zIndex: 1, animation: "pulseIn 1.5s infinite" },
  modalTitle: { fontSize: "2rem", color: "#4c1d39", fontWeight: "900", margin: "10px 0" },
  modalText: { color: "#64748b", fontSize: "15px", lineHeight: "1.6", margin: "10px 0 25px 0" },
  progressWrapper: { width: "100%", height: "8px", backgroundColor: "#f1f5f9", borderRadius: "10px", overflow: "hidden", marginBottom: "15px" },
  progressBar: { height: "100%", backgroundColor: "#ec4899", animation: "progressRun 3s linear forwards" },
  redirectText: { fontSize: "12px", color: "#94a3b8", fontWeight: "600", textTransform: "uppercase", letterSpacing: "1px" },
  durationText: { color: "#be185d", fontSize: "12px", fontWeight: "700", marginTop: "2px" }
};

export default Appointment;