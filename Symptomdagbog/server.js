import express from "express";
import cors from "cors";
import {
    opretRegistrering,
    hentRegistreringer
} from "./symptomregistreringer.js";
import { hentPatienter } from "./patients.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

app.get("/", (req, res) => {
    res.redirect("/index.html");
});

app.get("/api/patients", async (req, res) => {
    try {
        const patients = await hentPatienter();
        res.status(200).json(patients);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Databasefejl" });
    }
});

app.post("/api/registreringer", async (req, res) => {
    const { patient_id, symptom, severity } = req.body ?? {};

    if (!patient_id || !symptom || severity === undefined) {
        return res.status(400).json({
            error: "patient, symptom og sværhedsgrad skal med"
        });
    }

    const tilladteSymptomer = [
        "Migræne",
        "Svimmelhed",
        "Smerter",
        "Kvalme"
    ];

    if (!tilladteSymptomer.includes(symptom)) {
        return res.status(400).json({
            error: "ugyldigt symptom"
        });
    }

    const severityTal = Number(severity);

    if (
        !Number.isInteger(severityTal) ||
        severityTal < 1 ||
        severityTal > 5
    ) {
        return res.status(400).json({
            error: "sværhedsgrad skal være mellem 1 og 5"
        });
    }

    try {
        const registrering = await opretRegistrering(
            patient_id,
            symptom,
            severityTal
        );

        res.status(201).json(registrering);

    } catch (err) {
        console.error(err);

        if (err.code === "23503") {
            return res.status(400).json({
                error: "patient findes ikke"
            });
        }

        res.status(500).json({
            error: "serverfejl"
        });
    }
});


app.get("/api/registreringer", async (req, res) => {
    try {
        const registreringer = await hentRegistreringer();

        res.status(200).json(registreringer);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            error: "serverfejl"
        });
    }
});

app.listen(3000, () => {
    console.log("Serveren kører på http://localhost:3000");
});