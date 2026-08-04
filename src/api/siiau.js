import axios from "axios";
import * as cheerio from "cheerio";

const SIIAU_URL =
  "http://consulta.siiau.udg.mx/wco/sspseca.consulta_oferta";
const CORS_PROXY = "https://cors.sh/";
const PROXIED_URL = `${CORS_PROXY}${SIIAU_URL}`;

export function parseClases(html) {
  const $ = cheerio.load(html);
  const clases = [];

  $("table tr").each((index, element) => {
    const cells = $(element).find("td");

    if (cells.length >= 16) {
      const nrc = $(cells[0]).text().trim();
      const clave = $(cells[1]).text().trim();
      const materia = $(cells[2]).text().trim();
      const seccion = $(cells[3]).text().trim();
      const creditos = $(cells[4]).text().trim();
      const cupos = parseInt($(cells[5]).text().trim()) || 0;
      const disponibles = parseInt($(cells[6]).text().trim()) || 0;

      const horario = $(cells[9]).text().trim();

      let profesor = "";

      const pareceNombreProfesor = (texto) => {
        if (!texto || texto.length < 5) return false;

        const palabras = texto.trim().split(/\s+/);
        if (palabras.length < 2) return false;

        const soloCaracteresNombre = /^[a-zA-ZÁÉÍÓÚáéíóúñÑ\s,\.]+$/.test(texto);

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

      const rangoBusqueda = [];
      for (let i = 14; i < Math.min(cells.length, 26); i++) {
        const contenido = $(cells[i]).text().trim();
        if (contenido) {
          const contenidoLimpio = contenido
            .replace(/^\d+\s*/, "")
            .replace(/\n/g, " ")
            .trim();
          rangoBusqueda.push({ indice: i, texto: contenidoLimpio });
        }
      }

      for (const item of rangoBusqueda) {
        if (pareceNombreProfesor(item.texto)) {
          profesor = item.texto;
          break;
        }
      }

      if (!profesor) {
        for (const item of rangoBusqueda) {
          const texto = item.texto;
          if (texto.includes(",") && texto.length > 10) {
            const partes = texto.split(",");
            if (
              partes.length >= 2 &&
              partes[0].trim().length > 2 &&
              partes[1].trim().length > 2
            ) {
              profesor = texto;
              break;
            }
          } else if (texto.split(" ").length >= 3 && texto.length > 12) {
            const soloLetrasYEspacios = /^[a-zA-ZÁÉÍÓÚáéíóúñÑ\s]+$/.test(texto);
            if (soloLetrasYEspacios) {
              profesor = texto;
              break;
            }
          }
        }
      }

      if (!profesor) {
        profesor = "No asignado";
      }

      const fecha = $(cells[13]).text().trim();
      const edificio = $(cells[11]).text().trim();
      const aula = $(cells[12]).text().trim();

      if (nrc && clave) {
        clases.push({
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
        });
      }
    }
  });

  return clases;
}

export async function consultarCupos(formData) {
  const { ciclo, centro, clavecarrera, clavemateria } = formData;

  const params = new URLSearchParams({
    ciclop: ciclo || "",
    cup: centro || "",
    majrp: clavecarrera || "",
    crsep: clavemateria || "",
    materiap: "",
    horaip: "",
    horafp: "",
    edifp: "",
    aulap: "",
    ordenp: "0",
    mostrarp: "1000",
  });

  try {
    const response = await axios.post(PROXIED_URL, params, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      transformRequest: [(data) => data.toString()],
    });

    const clases = parseClases(response.data);

    return {
      success: true,
      data: clases,
      total: clases.length,
    };
  } catch (error) {
    console.error("Error al consultar SIIAU:", error.message);

    let mensaje = "Error al consultar la información del SIIAU";
    if (error.response) {
      mensaje = `El proxy CORS devolvió un error ${error.response.status}. Intenta más tarde.`;
    } else if (error.request) {
      mensaje =
        "No se pudo contactar el proxy CORS. Verifica tu conexión o intenta más tarde.";
    }

    return {
      success: false,
      error: mensaje,
    };
  }
}
