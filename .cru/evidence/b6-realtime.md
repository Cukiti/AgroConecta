# AX-02 · ensayo local B6

Fecha UTC: 2026-11-04T18:58:36.796Z. 156.0.4314.58, Edge sin interfaz, 1280×900. Sondeo 2000 ms, timeout 2500 ms. Un productor y un producto; Next compilado/API/PostgreSQL de prueba local. Dos sesiones: productor por HTTP y cliente en catálogo/detalle DOM. Puerto API efímero mediante proxy de prueba route.fetch, respuestas reales sin alterar. Reloj común Date.now, bracket 3 ms.

| Stock | Catálogo ms | Detalle ms | <=5000 ambos |
| --- | ---: | ---: | --- |
| 9 | 1544 | 1421 | Sí |
| 8 | 1981 | 1859 | Sí |
| 7 | 1998 | 1873 | Sí |
| 6 | 1999 | 1868 | Sí |
| 5 | 1996 | 1870 | Sí |
| 4 | 1999 | 1874 | Sí |
| 3 | 2010 | 1884 | Sí |
| 2 | 2001 | 1881 | Sí |
| 1 | 2000 | 1893 | Sí |
| 0 | 1991 | 1889 | Sí |

Máximo catálogo 2010 ms; detalle 1893 ms. Sin recarga ni interacción durante muestras. Comprobación de texto y atributo del DOM; no captura/revisión visual. Incluye cero y selección conservada. Pruebas adicionales: sesión sin renovación, offline/reconexión, visibilidad simulada/foco, error/timeout, ocultación/suspensión y acceso directo a media. El ensayo no acredita producción, redes arbitrarias, navegadores distintos ni throttling real de pestañas.
