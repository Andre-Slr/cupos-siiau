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
   npm start
   ```

   Esto ejecutará tanto el servidor backend (puerto 3001) como el frontend (puerto 5173).

3. **Uso manual** (si prefieres ejecutar por separado):

   ```bash
   # Terminal 1 - Servidor backend
   npm run server

   # Terminal 2 - Frontend
   npm run dev
   ```

4. **Abrir en el navegador**:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

## Cómo usar la aplicación

1. Completa los campos del formulario con los criterios de búsqueda:

   - **Ciclo**: Ejemplo `202502` (año + semestre)
   - **Centro**: Ejemplo `CUCEI`, `CUCEA`, etc.
   - **Clave de Carrera**: Ejemplo `ICOM`, `IADM`, etc.
   - **Clave de Materia**: Ejemplo `CC100`, `MT101`, etc.
   - **Nombre de Materia**: Búsqueda por nombre (parcial)
   - **Horarios**: Formato `HH:MM` (ejemplo: `07:00`)
   - **Edificio y Aula**: Para filtrar por ubicación específica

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

## API Endpoints

- `POST /api/consultar-cupos`: Realiza la consulta al SIIAU
  - Body: Objeto JSON con los parámetros de búsqueda
  - Response: Array de materias con información completa

## Notas importantes

- La aplicación hace web scraping del sitio oficial del SIIAU
- Es necesario que ambos servidores (backend y frontend) estén ejecutándose
- Los resultados se actualizan en tiempo real desde la fuente oficial
- Respeta los términos de uso de la Universidad de Guadalajara+ Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
