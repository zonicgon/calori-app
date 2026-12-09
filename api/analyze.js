// Función serverless de Vercel. La API key vive aquí, nunca en el navegador.
const MODELOS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]; // el segundo es respaldo

const ESQUEMA = {
  type: "OBJECT",
  properties: {
    hay_comida: { type: "BOOLEAN" },
    alimentos: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          nombre: { type: "STRING" },
          gramos: { type: "NUMBER" },
          kcal_por_100g: { type: "NUMBER" },
          proteinas_por_100g: { type: "NUMBER" },
          carbohidratos_por_100g: { type: "NUMBER" },
          grasas_por_100g: { type: "NUMBER" },
          confianza: { type: "STRING", enum: ["alta", "media", "baja"] },
        },
        required: ["nombre", "gramos", "kcal_por_100g", "proteinas_por_100g",
          "carbohidratos_por_100g", "grasas_por_100g", "confianza"],
      },
    },
    comentario: { type: "STRING" },
  },
  required: ["hay_comida", "alimentos", "comentario"],
};

const INSTRUCCION = `Eres un asistente de nutrición. Analiza la foto.
- Identifica cada alimento o bebida por separado (usa nombres comunes en Chile).
- Estima los gramos de cada uno usando como referencia el plato, cubiertos o manos.
- Entrega valores por 100 g del alimento tal como está preparado.
- Considera aceite, salsas y aderezos probables.
- Si no hay comida, responde hay_comida=false y alimentos=[].
- En "comentario" explica en una frase qué hace incierta la estimación.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "Falta GEMINI_API_KEY en Vercel" });

  const { imagen, detalle } = req.body || {};
  if (typeof imagen !== "string" || !imagen || imagen.length > 4_000_000) {
    return res.status(400).json({ error: "Imagen vacía o demasiado grande" });
  }

  const extra = typeof detalle === "string" && detalle.trim()
    ? `\nDato entregado por el usuario sobre la comida: ${detalle.slice(0, 200)}`
    : "";

  const cuerpo = JSON.stringify({
    contents: [{
      role: "user",
      parts: [
        { inline_data: { mime_type: "image/jpeg", data: imagen } },
        { text: INSTRUCCION + extra },
      ],
    }],
    generationConfig: { responseMimeType: "application/json", responseSchema: ESQUEMA },
  });

  let estado = 502;
  for (const modelo of MODELOS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: cuerpo,
          signal: AbortSignal.timeout(25000),
        }
      );
      if (!r.ok) {
        estado = r.status;
        console.error(modelo, r.status, await r.text());
        continue;
      }
      const data = await r.json();
      const texto = (data.candidates?.[0]?.content?.parts || [])
        .filter((p) => !p.thought)
        .map((p) => p.text || "")
        .join("");
      return res.status(200).json({ ...JSON.parse(texto), modelo });
    } catch (e) {
      console.error(modelo, e);
    }
  }

  const error = estado === 429
    ? "Se alcanzó el límite gratuito. Espera un momento e intenta otra vez."
    : "La IA no pudo responder. Revisa los logs en Vercel.";
  return res.status(estado === 429 ? 429 : 502).json({ error });
}
