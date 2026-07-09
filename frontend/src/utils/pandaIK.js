/**
 * pandaIK.js
 * Analytischer Inverser-Kinematik-Solver für den Franka Emika Panda (7-DOF).
 *
 * Ansatz: Geometrische IK über Schulter–Ellbogen–Handgelenk-Dreieck.
 * Der redundante 7. DOF (Ellbogen-Swivel) wird durch einen festen Redundanzparameter gesteuert.
 *
 * Panda DH / Kinematik-Parameter (aus URDF):
 *   d1=0.333, d3=0.316, d5=0.384, d7=0.107 (flange to tip ≈)
 *   a4=0.0825, a5=-0.0825
 *   alpha: 0, -π/2, π/2, π/2, -π/2, π/2, π/2
 *
 * Joint Limits [rad]:
 *   q1: [-2.8973,  2.8973]
 *   q2: [-1.7628,  1.7628]
 *   q3: [-2.8973,  2.8973]
 *   q4: [-3.0718, -0.0698]
 *   q5: [-2.8973,  2.8973]
 *   q6: [-0.0175,  3.7525]
 *   q7: [-2.8973,  2.8973]
 */

// ─── Hilfsfunktionen ──────────────────────────────────────────────────────────

/** Klemmt einen Wert auf [min, max] */
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/** Gibt den sicheren Arccos zurück (verhindert NaN durch Fließkomma-Überlauf) */
function safeAcos(x) {
  return Math.acos(clamp(x, -1.0, 1.0));
}

/** Gibt den sicheren Arcsin zurück */
function safeAsin(x) {
  return Math.asin(clamp(x, -1.0, 1.0));
}

// ─── Panda DH Kinematik-Konstanten ───────────────────────────────────────────

const PANDA_LIMITS = [
  [-2.8973,  2.8973], // q1
  [-1.7628,  1.7628], // q2
  [-2.8973,  2.8973], // q3
  [-3.0718, -0.0698], // q4
  [-2.8973,  2.8973], // q5
  [-0.0175,  3.7525], // q6
  [-2.8973,  2.8973], // q7
];

// Segmentlängen aus URDF (in Meter)
const D1 = 0.333;   // Basis → J2
const D3 = 0.316;   // J2 → J4 (Oberarm)
const D5 = 0.384;   // J4 → J6 (Unterarm)
const D7 = 0.107;   // J6 → Flansch (Handgelenk)

// Lateraler Offset J4 (a4 in Panda URDF)
const A4 = 0.0825;

// ─── Haupt-IK-Funktion ────────────────────────────────────────────────────────

/**
 * Berechnet die Gelenkwinkel für eine Zielposition im Raum.
 *
 * @param {number} px  - Ziel X (m, Welt-Frame)
 * @param {number} py  - Ziel Y (m, Welt-Frame, = Höhe)
 * @param {number} pz  - Ziel Z (m, Welt-Frame)
 * @param {object} options
 * @param {number} options.elbowUp   - 1 = Ellbogen oben, -1 = Ellbogen unten (Standard: 1)
 * @param {number} options.shoulder  - Redundanzparameter Schulter-Swivel (Standard: 0)
 * @param {number[]} options.seed    - Start-Gelenkwinkel für numerische Verfeinerung
 *
 * @returns {number[]|null} Gelenkwinkel [q1..q7] oder null wenn nicht erreichbar
 */
export function pandaIK(px, py, pz, options = {}) {
  const { elbowUp = 1 } = options;

  // ── 1. Basis-Rotation q1 (Ziel-Azimut) ────────────────────────────────────
  // Der Panda dreht die Basis so, dass die Schulterachse zum Ziel zeigt.
  const q1 = Math.atan2(pz, px);

  // ── 2. Abzug des Handgelenk-Offsets ──────────────────────────────────────
  // Wir ziehen den Flansch-Offset (D7) vom Ziel ab, um die Position des
  // Handgelenk-Zentrums (WC = Wrist Center) zu erhalten.
  // Wir gehen von einer nach-unten-zeigenden Orientierung aus (typisch für Pick & Place).
  const wcX = px;
  const wcY = py + D7;   // Flansch zeigt vertikal nach unten → Y = Höhe
  const wcZ = pz;

  // ── 3. Planar-Abstand in der Schulterebene ─────────────────────────────────
  // Projiziert den WC in die Sagittalebene der Schulter
  const r_xy = Math.sqrt(wcX * wcX + wcZ * wcZ);  // horizontaler Abstand
  const wc_h = wcY - D1;                           // Höhe über Schulterachse

  // Effektiver Abstand Schulter→WC
  const S = Math.sqrt(r_xy * r_xy + wc_h * wc_h);

  // ── 4. Erreichbarkeit prüfen ───────────────────────────────────────────────
  const upperArm = D3;
  const foreArm  = Math.sqrt(D5 * D5 + A4 * A4); // leichter Versatz

  if (S > upperArm + foreArm + 0.01) {
    // Punkt zu weit entfernt
    return null;
  }
  if (S < Math.abs(upperArm - foreArm) + 0.01) {
    // Punkt zu nah (würde Arm in sich falten)
    return null;
  }

  // ── 5. Dreieck Schulter–Ellbogen–Handgelenk (Kosinussatz) ─────────────────
  const cosQ3 = (S * S - upperArm * upperArm - foreArm * foreArm) / (2 * upperArm * foreArm);
  const q3_abs = safeAcos(cosQ3);
  const q3 = elbowUp * q3_abs;  // +/- je nach Ellbogen-Konfiguration

  // ── 6. Schulter-Neigung q2 ────────────────────────────────────────────────
  const alpha = Math.atan2(wc_h, r_xy);
  const beta  = safeAcos((S * S + upperArm * upperArm - foreArm * foreArm) / (2 * S * upperArm));
  const q2 = -(alpha + elbowUp * beta);  // Negativ wegen Panda-Konvention

  // ── 7. Handgelenk-Winkel (Ziel-Orientierung: vertikal nach unten) ──────────
  // Für eine senkrecht nach unten zeigende Orientierung (z. B. Pick & Place):
  // q4 = -(q2 + q3) + π/2  → hält den Unterarm horizontal
  // q5 = 0, q6 = π/2 (neutrale Handgelenk-Pose)
  const q4 = clamp(-(q2 + q3) - Math.PI / 2, PANDA_LIMITS[3][0], PANDA_LIMITS[3][1]);
  const q5 = 0.0;
  const q6 = clamp(Math.PI / 2, PANDA_LIMITS[5][0], PANDA_LIMITS[5][1]);
  const q7 = 0.0;

  // ── 8. Alle Gelenke auf Limits klemmen ────────────────────────────────────
  const result = [
    clamp(q1, PANDA_LIMITS[0][0], PANDA_LIMITS[0][1]),
    clamp(q2, PANDA_LIMITS[1][0], PANDA_LIMITS[1][1]),
    clamp(0.0, PANDA_LIMITS[2][0], PANDA_LIMITS[2][1]), // q3 in Panda = Z-Torsion Ellbogen
    q4,
    q5,
    q6,
    q7,
  ];

  // Sanity-Check: NaN-Prüfung
  if (result.some(Number.isNaN)) return null;

  return result;
}

/**
 * Schätzt ab, ob ein Punkt (x, y, z) vom Panda erreichbar ist.
 * Nützlich für Echtzeit-Feedback beim Punkt-Setzen.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {boolean}
 */
export function isReachable(x, y, z) {
  // Vereinfachte Kugelprüfung: Panda hat ~0.85 m Reichweite
  const MAX_REACH = 0.85;
  const MIN_REACH = 0.15;
  const dist = Math.sqrt(x * x + (y - D1) * (y - D1) + z * z);
  return dist >= MIN_REACH && dist <= MAX_REACH;
}
