import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});


// -----------------------
// OPRET REGISTRERING
// -----------------------

export async function opretRegistrering(
    patientId,
    symptom,
    severity
) {
    const result = await pool.query(
        `INSERT INTO symptomregistreringer
        (patient_id, symptom, severity)
        VALUES ($1, $2, $3)
        RETURNING id, patient_id, symptom, severity, dato`,
        [
            patientId,
            symptom,
            severity
        ]
    );

    return result.rows[0];
}


// -----------------------
// HENT REGISTRERINGER
// KUN FOR DEN AKTUELLE PATIENT
// -----------------------

export async function hentRegistreringer(patientId) {
    const result = await pool.query(
        `SELECT id, patient_id, symptom, severity, dato
        FROM symptomregistreringer
        WHERE patient_id = $1
        ORDER BY dato DESC`,
        [patientId]
    );

    return result.rows;
}