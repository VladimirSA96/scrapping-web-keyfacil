const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;
const BASE_URL = "https://api.vitekey.com/keyfact/public";

// 📁  carpeta PDFs
const carpetaPDF = path.join(__dirname, "pdfs");
if (!fs.existsSync(carpetaPDF)) {
    fs.mkdirSync(carpetaPDF);
    console.log("📁 Carpeta /pdfs creada");
}

app.use("/pdfs", express.static(carpetaPDF));

// 🔍 Buscar comprobante
async function buscarComprobante(data) {
    try {
        const res = await fetch(`${BASE_URL}/search-invoice`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'https://keyfacil.com',
                'Referer': 'https://keyfacil.com/'
            },
            body: JSON.stringify(data)
        });

        if (!res.ok) {
            throw new Error(`Error HTTP: ${res.status}`);
        }

        const json = await res.json();
        return json;
    } catch (error) {
        console.error("Error buscando comprobante:", error.message);
        return null;
    }
}


// DESCARGAR PDF
async function descargarPDF(company_id, id, nombreArchivo) {
    try {
        const url = `${BASE_URL}/search-invoice/pdf?company_id=${company_id}&id=${id}`;
        const res = await fetch(url);

        if (!res.ok) {
            throw new Error(`Error descargando PDF: ${res.status}`);
        }

        const buffer = Buffer.from(await res.arrayBuffer());
        const rutaArchivo = path.join(carpetaPDF, nombreArchivo);
        fs.writeFileSync(rutaArchivo, buffer);

        console.log(`PDF guardado: ${nombreArchivo}`);
        return rutaArchivo;
    } catch (error) {
        console.error("Error descargando PDF:", error.message);
    }
}

// EndPoint Principal
app.post("/api/comprobante", async (req, res) => {
    try {
        const payload = req.body;
        const data = await buscarComprobante(payload);

        if (!data || !data.id) {
            return res.status(404).json({ message: "No encontrado" });
        }

        const nombreArchivo = `${data.serie}-${data.number}.pdf`;
        await descargarPDF(data.company_id, data.id, nombreArchivo);

        res.json({
            ok: true,
            data,
            archivo: `http://localhost:3000/pdfs/${nombreArchivo}`
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
})

app.listen(PORT, () => {
    console.log(`✅ Backend corriendo en http://localhost:${PORT}`);
})