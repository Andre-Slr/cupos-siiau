import express from "express";
import cors from "cors";
import axios from "axios";
import * as cheerio from "cheerio";

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

// Función para parsear los datos de la página del SIIAU
function parseClases(html) {
  const $ = cheerio.load(html);
  const clases = [];

  // Buscar las filas de la tabla que contienen los datos
  $("table tr").each((index, element) => {
    const cells = $(element).find("td");

    // Solo procesar filas que tengan suficientes celdas (las filas principales)
    if (cells.length >= 16) {
      const nrc = $(cells[0]).text().trim();
      const clave = $(cells[1]).text().trim();
      const materia = $(cells[2]).text().trim();
      const seccion = $(cells[3]).text().trim();
      const creditos = $(cells[4]).text().trim();
      const cupos = parseInt($(cells[5]).text().trim()) || 0;
      const disponibles = parseInt($(cells[6]).text().trim()) || 0;

      // El horario real está en la celda 9
      const horario = $(cells[9]).text().trim();

      // El profesor podría estar en diferentes celdas según la estructura
      // Vamos a intentar varias celdas para encontrar el nombre del profesor
      let profesor = "";

      // Función para verificar si un texto parece un nombre de profesor
      const pareceNombreProfesor = (texto) => {
        if (!texto || texto.length < 5) return false;

        // Debe tener al menos dos palabras (nombre y apellido)
        const palabras = texto.trim().split(/\s+/);
        if (palabras.length < 2) return false;

        // Debe contener solo letras, espacios, comas y puntos
        const soloCaracteresNombre = /^[a-zA-ZÁÉÍÓÚáéíóúñÑ\s,\.]+$/.test(texto);

        // No debe ser código de edificio, aula o horario
        const esCodigoEdificio = /^[A-Z]{2,5}\d*$/i.test(texto.trim());
        const esAula = /^[A-Z]\d{2,4}$/i.test(texto.trim());
        const esHorario = /^\d{4}-\d{4}$/.test(texto.trim());
        const tienePuntos = /^[\.\s]*[LMIJVSD\s\.]*$/.test(texto);

        return (
          soloCaracteresNombre &&
          !esCodigoEdificio &&
          !esAula &&
          !esHorario &&
          !tienePuntos
        );
      };

      // Buscar en un rango amplio de celdas (del 14 al 25)
      const rangoBusqueda = [];
      for (let i = 14; i < Math.min(cells.length, 26); i++) {
        const contenido = $(cells[i]).text().trim();
        if (contenido) {
          // Limpiar el contenido de números y saltos de línea al inicio
          const contenidoLimpio = contenido
            .replace(/^\d+\s*/, "")
            .replace(/\n/g, " ")
            .trim();
          rangoBusqueda.push({ indice: i, texto: contenidoLimpio });
        }
      }

      // Buscar el primer texto que parezca un nombre de profesor
      for (const item of rangoBusqueda) {
        if (pareceNombreProfesor(item.texto)) {
          profesor = item.texto;
          console.log(
            `Profesor encontrado en celda ${item.indice}: "${profesor}"`
          );
          break;
        }
      }

      // Si no encontramos nada, buscar patrones más específicos
      if (!profesor) {
        for (const item of rangoBusqueda) {
          const texto = item.texto;
          // Buscar nombres que contengan coma (formato: APELLIDO, NOMBRE)
          if (texto.includes(",") && texto.length > 10) {
            const partes = texto.split(",");
            if (
              partes.length >= 2 &&
              partes[0].trim().length > 2 &&
              partes[1].trim().length > 2
            ) {
              profesor = texto;
              console.log(
                `Profesor encontrado (formato con coma) en celda ${item.indice}: "${profesor}"`
              );
              break;
            }
          }
          // Buscar nombres con al menos 3 palabras
          else if (texto.split(" ").length >= 3 && texto.length > 12) {
            const soloLetrasYEspacios = /^[a-zA-ZÁÉÍÓÚáéíóúñÑ\s]+$/.test(texto);
            if (soloLetrasYEspacios) {
              profesor = texto;
              console.log(
                `Profesor encontrado (3+ palabras) en celda ${item.indice}: "${profesor}"`
              );
              break;
            }
          }
        }
      }

      // Si no se encontró profesor, usar "No asignado"
      if (!profesor) {
        profesor = "No asignado";
      }

      // Información adicional
      const fecha = $(cells[13]).text().trim();
      const edificio = $(cells[11]).text().trim();
      const aula = $(cells[12]).text().trim();

      if (nrc && clave) {
        const claseData = {
          nrc,
          clave,
          materia,
          seccion,
          creditos,
          cupos,
          disponibles,
          profesor,
          horario,
          fecha,
          edificio,
          aula,
        };

        clases.push(claseData);
      }
    }
  });

  console.log(`Se parsearon ${clases.length} clases correctamente`);
  return clases;
}

app.post("/api/consultar-cupos", async (req, res) => {
  try {
    const { ciclo, centro, clavecarrera, clavemateria } = req.body;

    // Parámetros para la consulta
    const params = new URLSearchParams({
      ciclop: ciclo || "",
      cup: centro || "",
      majrp: clavecarrera || "",
      crsep: clavemateria || "",
      materiap: "", // Campo eliminado del formulario
      horaip: "", // Campo eliminado del formulario
      horafp: "", // Campo eliminado del formulario
      edifp: "", // Campo eliminado del formulario
      aulap: "", // Campo eliminado del formulario
      ordenp: "0",
      mostrarp: "1000",
    });

    // Realizar la consulta al SIIAU
    const response = await axios.post(
      "http://consulta.siiau.udg.mx/wco/sspseca.consulta_oferta",
      params,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      }
    );

    // Parsear los datos
    const clases = parseClases(response.data);

    res.json({
      success: true,
      data: clases,
      total: clases.length,
    });
  } catch (error) {
    console.error("Error al consultar SIIAU:", error.message);
    res.status(500).json({
      success: false,
      error: "Error al consultar la información del SIIAU",
    });
  }
});

app.listen(port, () => {
  console.log(`Servidor ejecutándose en http://localhost:${port}`);
});
