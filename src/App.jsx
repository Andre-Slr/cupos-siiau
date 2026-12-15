import { useState, useEffect } from 'react'
import { consultarCupos } from './api/siiau'
import calendarioImg from './assets/calendario.png'
import './App.css'

const DEFAULT_TITLE = 'Consulta Cupos SIIAU'
const getDefaultCycle = () => {
  const now = new Date()
  const year = now.getFullYear()
  const nextTerm = now.getMonth() < 7 ? '20' : '10'

  return `${nextTerm === '10' ? year + 1 : year}${nextTerm}`
}

const DEFAULT_CYCLE = getDefaultCycle()
const CYCLE_OPTIONS = (() => {
  let year = Number(DEFAULT_CYCLE.slice(0, 4))
  let term = Number(DEFAULT_CYCLE.slice(4))

  return Array.from({ length: 5 }, () => {
    const option = {
      value: `${year}${term}`,
      label: `${year} ${term === 10 ? 'A' : 'B'}`
    }

    if (term === 10) {
      year -= 1
      term = 20
    } else {
      term = 10
    }

    return option
  })
})()

function App() {
  const [formData, setFormData] = useState({
    ciclo: DEFAULT_CYCLE,
    centro: '',
    clavecarrera: '',
    clavemateria: ''
  });
  
  const [clases, setClases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [updateInterval, setUpdateInterval] = useState(null);
  const [previousResults, setPreviousResults] = useState([]);
  const [savedFormData, setSavedFormData] = useState(null); // Para guardar los datos del formulario
  const [updateIntervalSeconds, setUpdateIntervalSeconds] = useState(30); // Segundos configurable
  const [lastUpdateTime, setLastUpdateTime] = useState(null); // Última actualización

  // Centros universitarios disponibles con sus códigos correctos
  const centrosUniversitarios = [
    { value: '', label: 'Selecciona un centro universitario' },
    { value: 'A', label: 'CUAAD - Centro Universitario de Arte, Arquitectura y Diseño' },
    { value: 'B', label: 'CUCBA - Centro Universitario de Ciencias Biológicas y Agropecuarias' },
    { value: 'C', label: 'CUCEA - Centro Universitario de Ciencias Económico Administrativas' },
    { value: 'D', label: 'CUCEI - Centro Universitario de Ciencias Exactas e Ingenierías' },
    { value: 'E', label: 'CUCS - Centro Universitario de Ciencias de la Salud' },
    { value: 'F', label: 'CUCSH - Centro Universitario de Ciencias Sociales y Humanidades' },
    { value: 'G', label: 'CUCOSTA - Centro Universitario de la Costa' },
    { value: 'H', label: 'CUCOSTA SUR - Centro Universitario de la Costa Sur' },
    { value: 'I', label: 'CUCSUR - Centro Universitario del Sur' },
    { value: 'J', label: 'CULAGOS - Centro Universitario de los Lagos' },
    { value: 'K', label: 'CUALTOS - Centro Universitario de los Altos' },
    { value: 'L', label: 'CUNORTE - Centro Universitario del Norte' },
    { value: 'M', label: 'CUTONALÁ - Centro Universitario de Tonalá' },
    { value: 'N', label: 'CUVALLES - Centro Universitario de los Valles' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Procesar la clave de materia: convertir a mayúsculas y quitar espacios
    let processedValue = value;
    if (name === 'clavemateria') {
      processedValue = value.toUpperCase().replace(/\s+/g, '');
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: processedValue
    }));
  };

  // Función para reproducir sonido de alerta
  const playAlert = () => {
    // Crear un sonido usando Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 1);
  };

  // Función para verificar si hay nuevos cupos disponibles
  const checkForNewCupos = (newClases, oldClases) => {
    if (!oldClases.length) return false;
    
    for (let newClase of newClases) {
      const oldClase = oldClases.find(c => c.nrc === newClase.nrc);
      if (!oldClase) {
        // Nueva clase encontrada
        if (newClase.disponibles > 0) {
          return true;
        }
      } else if (oldClase.disponibles === 0 && newClase.disponibles > 0) {
        // Clase que antes no tenía cupos ahora sí tiene
        return true;
      }
    }
    return false;
  };

  const performSearch = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await consultarCupos(formData);
      if (response.success) {
        const newClases = response.data;

        // Verificar si hay nuevos cupos disponibles
        if (autoUpdate && checkForNewCupos(newClases, previousResults)) {
          playAlert();
          // Mostrar notificación
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('¡Cupos disponibles!', {
              body: 'Se encontraron materias con cupos disponibles',
              icon: '/vite.svg'
            });
          }
        }

        setClases(newClases);
        setPreviousResults(newClases);
        setShowResults(true);
        setLastUpdateTime(new Date()); // Actualizar tiempo de última consulta
      } else {
        setError(response.error || 'Error al obtener los datos');
      }
    } catch (err) {
      setError('Error inesperado al consultar SIIAU.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Guardar los datos del formulario antes de hacer la consulta
    setSavedFormData({...formData});
    await performSearch();
  };

  const handleNewConsult = () => {
    // Parar actualización automática si está activa
    if (updateInterval) {
      clearInterval(updateInterval);
      setUpdateInterval(null);
    }
    setAutoUpdate(false);
    setShowResults(false);
    setClases([]);
    setError('');
    setPreviousResults([]);
    setLastUpdateTime(null);
    // Restaurar los datos guardados del formulario en lugar de limpiarlos
    if (savedFormData) {
      setFormData(savedFormData);
    } else {
      setFormData({
        ciclo: DEFAULT_CYCLE,
        centro: '',
        clavecarrera: '',
        clavemateria: ''
      });
    }
  };

  // Función para manejar la actualización automática
  const handleAutoUpdate = (enabled) => {
    setAutoUpdate(enabled);
    
    if (enabled) {
      // Solicitar permisos de notificación
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }
      
      // Configurar intervalo de actualización con segundos configurables
      const interval = setInterval(() => {
        performSearch();
      }, updateIntervalSeconds * 1000); // Convertir segundos a millisegundos
      
      setUpdateInterval(interval);
    } else {
      // Limpiar intervalo
      if (updateInterval) {
        clearInterval(updateInterval);
        setUpdateInterval(null);
      }
    }
  };

  // Función para cambiar el intervalo de actualización
  const handleIntervalChange = (newSeconds) => {
    setUpdateIntervalSeconds(newSeconds);
    
    // Si la actualización automática está activa, reiniciar con el nuevo intervalo
    if (autoUpdate) {
      // Limpiar intervalo actual
      if (updateInterval) {
        clearInterval(updateInterval);
      }
      
      // Crear nuevo intervalo
      const interval = setInterval(() => {
        performSearch();
      }, newSeconds * 1000);
      
      setUpdateInterval(interval);
    }
  };

  // Función para formatear el tiempo de última actualización
  const formatLastUpdate = (date) => {
    if (!date) return '';
    
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) {
      return `hace ${diffInSeconds} segundo${diffInSeconds !== 1 ? 's' : ''}`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `hace ${minutes} minuto${minutes !== 1 ? 's' : ''}`;
    } else {
      return date.toLocaleTimeString();
    }
  };

  // Limpiar intervalo al desmontar el componente
  useEffect(() => {
    return () => {
      if (updateInterval) {
        clearInterval(updateInterval);
      }
    };
  }, [updateInterval]);

  // Establecer el favicon dinámicamente
  useEffect(() => {
    const link = document.querySelector("link[rel='icon']") || document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/png';
    link.href = calendarioImg;
    if (!link.parentNode) {
      document.head.appendChild(link);
    }
  }, []);

  // Actualizar el título de la página según la consulta
  useEffect(() => {
    if (!showResults) {
      document.title = DEFAULT_TITLE;
      return;
    }

    const { clavemateria, clavecarrera, centro } = formData;
    const firstMateria = clases[0]?.materia;

    if (clavemateria && firstMateria) {
      document.title = `${firstMateria} (${clavemateria}) - SIIAU`;
    } else if (clavecarrera) {
      document.title = `Cupos ${clavecarrera}${centro ? ` - ${centro}` : ''} - SIIAU`;
    } else if (centro) {
      document.title = `Cupos ${centro} - SIIAU`;
    } else {
      document.title = DEFAULT_TITLE;
    }
  }, [showResults, formData, clases]);

  // Efecto para actualizar el texto de "última actualización" en tiempo real
  useEffect(() => {
    if (!lastUpdateTime) return;

    const updateTimer = setInterval(() => {
      // Forzar re-render para actualizar el texto de tiempo
      setLastUpdateTime(prev => prev);
    }, 1000); // Actualizar cada segundo

    return () => clearInterval(updateTimer);
  }, [lastUpdateTime]);

  // Función para copiar NRC al portapapeles
  const copiarNRC = async (nrc) => {
    try {
      await navigator.clipboard.writeText(nrc);
      
      // Mostrar notificación temporal
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('NRC Copiado', {
          body: `NRC ${nrc} copiado al portapapeles`,
          icon: '/vite.svg'
        });
      }
      
      // También mostrar un alert temporal
      const originalTitle = document.title;
      document.title = `✅ NRC ${nrc} copiado`;
      setTimeout(() => {
        document.title = originalTitle;
      }, 2000);
      
    } catch (err) {
      console.error('Error al copiar al portapapeles:', err);
      
      // Fallback: mostrar el NRC en un alert
      alert(`NRC: ${nrc}\n\n(No se pudo copiar automáticamente, pero puedes copiarlo manualmente)`);
    }
  };

  // Función para determinar la clase CSS según los cupos disponibles
  const getCuposClass = (disponibles) => {
    if (disponibles === 0) return 'cupos-0';
    if (disponibles < 10) return 'cupos-bajo';
    return 'cupos-alto';
  };

  // Si se están mostrando los resultados, renderizar la página de resultados
  if (showResults) {
    // Obtener el nombre del centro seleccionado para mostrar en el header
    const centroSeleccionado = centrosUniversitarios.find(c => c.value === formData.centro);
    const nombreCentro = centroSeleccionado ? centroSeleccionado.label : formData.centro;
    
    return (
      <div className="results-container">
        <div className="results-hero">
          <h1>🎓 Resultados de Consulta - SIIAU UDG</h1>
          <div className="query-info">
            <div className="query-item">
              <span className="query-label">🏛️ Centro:</span>
              <span className="query-value">{nombreCentro}</span>
            </div>
            {formData.clavecarrera && (
              <div className="query-item">
                <span className="query-label">🎯 Carrera:</span>
                <span className="query-value">{formData.clavecarrera}</span>
              </div>
            )}
            {formData.clavemateria && (
              <div className="query-item">
                <span className="query-label">📚 Materia:</span>
                <span className="query-value">{formData.clavemateria}</span>
              </div>
            )}
            <div className="query-item">
              <span className="query-label">📅 Ciclo:</span>
              <span className="query-value">{formData.ciclo}</span>
            </div>
          </div>
        </div>

        <div className="results-header">
          <div className="total-results">
            <span className="results-count">{clases.length}</span>
            <span className="results-text">clases encontradas</span>
          </div>
          <div className="results-controls">
            <div className="update-controls">
              <label className="auto-update-label">
                <input
                  type="checkbox"
                  checked={autoUpdate}
                  onChange={(e) => handleAutoUpdate(e.target.checked)}
                />
                <span className="toggle-text">Actualización automática</span>
              </label>
              
              <div className="interval-selector">
                <label htmlFor="interval">⏱️ Intervalo:</label>
                <select
                  id="interval"
                  value={updateIntervalSeconds}
                  onChange={(e) => handleIntervalChange(Number(e.target.value))}
                  className="interval-select"
                >
                  <option value={5}>5 segundos</option>
                  <option value={10}>10 segundos</option>
                  <option value={15}>15 segundos</option>
                  <option value={30}>30 segundos</option>
                  <option value={60}>1 minuto</option>
                  <option value={120}>2 minutos</option>
                  <option value={300}>5 minutos</option>
                </select>
              </div>
            </div>
            
            <button onClick={handleNewConsult} className="back-button">
              <span className="button-icon">⬅️</span>
              Nueva consulta
            </button>
          </div>
        </div>
        
        {autoUpdate && (
          <div className="auto-update-info">
            <div className="status-icon">🔄</div>
            <div className="status-text">
              <strong>Actualizando automáticamente</strong> cada {updateIntervalSeconds} segundos.
              <br />
              <small>Se reproducirá un sonido 🔊 si hay nuevos cupos disponibles.</small>
            </div>
          </div>
        )}
        
        {lastUpdateTime && (
          <div className="last-update-info">
            <span className="update-icon">⏰</span>
            <span>Última actualización: <strong>{formatLastUpdate(lastUpdateTime)}</strong></span>
          </div>
        )}
        
        <div className="results-grid">
          {clases.map((clase, index) => (
            <div 
              key={index} 
              className={`clase-card ${getCuposClass(clase.disponibles)}`}
              onClick={() => copiarNRC(clase.nrc)}
              title={`Haz clic para copiar el NRC: ${clase.nrc}`}
              style={{ cursor: 'pointer' }}
            >
              <div className="card-header">
                <div className="nrc-badge">📋 NRC: {clase.nrc}</div>
                <div className={`cupos-badge ${getCuposClass(clase.disponibles)}`}>
                  {clase.disponibles} / {clase.cupos}
                </div>
              </div>
              
              <div className="card-content">
                <div className="materia-title">{clase.materia}</div>
                <div className="clave-info">🎓 {clase.clave} - Sección {clase.seccion}</div>
                
                <div className="profesor-info">
                  <span className="profesor-icon">👨‍🏫</span>
                  <span className="profesor-name">{clase.profesor}</span>
                </div>
                
                {clase.horario && (
                  <div className="horario-info">
                    <span className="horario-icon">🕒</span>
                    <span className="horario-text">{clase.horario}</span>
                  </div>
                )}
                
                {clase.edificio && clase.aula && (
                  <div className="ubicacion-info">
                    <span className="ubicacion-icon">📍</span>
                    <span className="ubicacion-text">{clase.edificio} - {clase.aula}</span>
                  </div>
                )}
              </div>
              
              <div className="card-footer">
                <div className="cupos-status">
                  {clase.disponibles === 0 ? (
                    <span className="status-full">❌ Sin cupos</span>
                  ) : clase.disponibles < 10 ? (
                    <span className="status-few">⚠️ Pocos cupos</span>
                  ) : (
                    <span className="status-available">✅ Disponible</span>
                  )}
                </div>
                <div className="click-hint">
                  🖱️ Clic para copiar NRC
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="hero-section">
        <h1>🎓 Consulta de Cupos SIIAU</h1>
        <p>Consulta la disponibilidad de cupos en las materias del Sistema de Información de la Universidad de Guadalajara</p>
      </div>
      
      <div className="form-wrapper">
        <form onSubmit={handleSubmit} className="form-container">
          <div className="form-title">
            <h2>📋 Configurar Búsqueda</h2>
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="ciclo">📅 Ciclo Escolar:</label>
              <select
                id="ciclo"
                name="ciclo"
                value={formData.ciclo}
                onChange={handleInputChange}
                required
                className="form-select"
              >
                {CYCLE_OPTIONS.map(cycle => (
                  <option key={cycle.value} value={cycle.value}>
                    {cycle.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label htmlFor="centro">🏛️ Centro Universitario:</label>
              <select
                id="centro"
                name="centro"
                value={formData.centro}
                onChange={handleInputChange}
                required
                className="form-select"
              >
                {centrosUniversitarios.map(centro => (
                  <option key={centro.value} value={centro.value}>
                    {centro.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="clavecarrera">🎯 Clave de Carrera:</label>
              <input
                type="text"
                id="clavecarrera"
                name="clavecarrera"
                value={formData.clavecarrera}
                onChange={handleInputChange}
                placeholder="Ej: ICOM (opcional)"
                className="form-input"
              />
              <small className="field-hint">Opcional - deja vacío para ver todas las carreras</small>
            </div>
            
            <div className="form-group">
              <label htmlFor="clavemateria">📚 Clave de Materia:</label>
              <input
                type="text"
                id="clavemateria"
                name="clavemateria"
                value={formData.clavemateria}
                onChange={handleInputChange}
                placeholder="Ej: CC100 (opcional)"
                className="form-input"
              />
              <small className="field-hint">Opcional - deja vacío para ver todas las materias</small>
            </div>
          </div>

          <button 
            type="submit" 
            className="submit-button"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="loading-spinner">⏳</span>
                Consultando...
              </>
            ) : (
              <>
                <span className="search-icon">🔍</span>
                Consultar Cupos
              </>
            )}
          </button>
        </form>
      </div>

      {error && (
        <div className="error-message">
          <span className="error-icon">❌</span>
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}

export default App
