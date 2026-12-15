# Consulta de Cupos SIIAU

Una aplicación web para consultar la disponibilidad de cupos en las materias del Sistema de Información de la Universidad de Guadalajara (SIIAU).

## Características

- **Formulario de consulta**: Permite filtrar por ciclo, centro universitario, carrera, materia, horarios, edificio y aula
- **Web scraping**: Consulta directa a la página oficial del SIIAU
- **Visualización inteligente**:
  - 🔴 **Rojo**: Materias sin cupos disponibles (0 cupos)
  - 🟠 **Naranja**: Materias con pocos cupos (menos de 10)
  - 🟢 **Verde**: Materias con disponibilidad alta (10 o más cupos)
- **Ventana nueva**: Los resultados se muestran en una nueva ventana para fácil consulta

## Tecnologías utilizadas

- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **Web scraping**: Axios + Cheerio
- **Estilo**: CSS personalizado con diseño responsivo

## Instalación y uso

1. **Instalar dependencias**:

   ```bash
   npm install
   ```

2. **Ejecutar la aplicación**:

   ```bash
   npm run dev
   ```

3. **Abrir en el navegador**:
   - http://localhost:5173

## Cómo usar la aplicación

1. Completa los campos del formulario con los criterios de búsqueda:

   - **Ciclo**: Ejemplo `202602` (año + semestre)
   - **Centro**: Ejemplo `CUCEI`, `CUCEA`, etc.
   - **Clave de Carrera**: Ejemplo `ICOM`, `IADM`, etc.
   - **Clave de Materia**: Ejemplo `CC100`, `MT101`, etc.

2. Haz clic en "Consultar Cupos"

3. Los resultados aparecerán en una nueva ventana con:
   - Información completa de cada materia
   - Código de colores según disponibilidad
   - Detalles de horarios, profesores y ubicación

## Estructura del proyecto

```
cupos-siiau/
├── server.js              # Servidor backend para web scraping
├── src/
│   ├── App.jsx            # Componente principal React
│   ├── App.css            # Estilos de la aplicación
│   └── main.jsx           # Punto de entrada React
├── package.json           # Dependencias y scripts
└── index.html             # Template HTML
```

## Notas importantes

- La aplicación hace web scraping del sitio oficial del SIIAU
- La consulta usa [corsproxy.net](https://corsproxy.net/) como proxy público para evitar restricciones CORS; no requiere una clave, pero su disponibilidad y límites dependen de ese servicio externo
- Los resultados se actualizan en tiempo real desde la fuente oficial
- Respeta los términos de uso de la Universidad de Guadalajara + Vite

