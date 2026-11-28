# AX-02 · ensayo local B6

Fecha UTC: 2026-11-28T21:02:59.526Z. 158.0.4370.45, Edge sin interfaz, 1280×900. Sondeo 2000 ms, timeout 2500 ms. Un productor y un producto; Next compilado/API/PostgreSQL de prueba local. Dos sesiones: productor por HTTP y cliente en catálogo/detalle DOM. Puerto API efímero mediante proxy de prueba route.fetch, respuestas reales sin alterar. Reloj común Date.now, bracket 3 ms.

| Stock | Catálogo ms | Detalle ms | <=5000 ambos |
| --- | ---: | ---: | --- |
| 9 | 1415 | 1500 | Sí |
| 8 | 1938 | 1966 | Sí |
| 7 | 1887 | 1901 | Sí |
| 6 | 1951 | 1978 | Sí |
| 5 | 1993 | 2006 | Sí |
| 4 | 1948 | 1969 | Sí |
| 3 | 1975 | 1997 | Sí |
| 2 | 1987 | 2008 | Sí |
| 1 | 1991 | 1996 | Sí |
| 0 | 2013 | 2005 | Sí |

Máximo catálogo 2013 ms; detalle 2008 ms. Sin recarga ni interacción durante muestras. Comprobación de texto y atributo del DOM; no captura/revisión visual. Incluye cero y selección conservada. Pruebas adicionales: sesión sin renovación, offline/reconexión, visibilidad simulada/foco, error/timeout, ocultación/suspensión y acceso directo a media. El ensayo no acredita producción, redes arbitrarias, navegadores distintos ni throttling real de pestañas.
