        const ESTRESORES = [
            "La competencia con los compañeros del grupo",
            "Sobrecarga de tareas y trabajos escolares",
            "La personalidad y el carácter del profesor",
            "Las evaluaciones de los profesores (exámenes, ensayos, trabajos de investigación, etc.)",
            "El tipo de trabajo que te piden los profesores (consulta de temas, fichas de trabajo, ensayos, mapas conceptuales, etc.)",
            "No entender los temas que se abordan en la clase",
            "Participación en clase (responder a preguntas, exposiciones, etc.)",
            "Tiempo limitado para hacer el trabajo"
        ];

        const SINTOMAS_FISICOS = [
            "Trastornos en el sueño (insomnio o pesadillas)",
            "Fatiga crónica (cansancio permanente)",
            "Dolores de cabeza o migrañas",
            "Problemas de digestión, dolor abdominal o diarrea",
            "Rascarse, morderse las uñas, frotarse, etc.",
            "Somnolencia o mayor necesidad de dormir"
        ];

        const SINTOMAS_PSICO = [
            "Inquietud (incapacidad de relajarse y estar tranquilo)",
            "Sentimientos de depresión y tristeza (decaído)",
            "Ansiedad, angustia o desesperación",
            "Problemas de concentración",
            "Sentimiento de agresividad o aumento de irritabilidad"
        ];

        const SINTOMAS_COMP = [
            "Conflictos o tendencia a polemizar o discutir",
            "Aislamiento de los demás",
            "Desgano para realizar las labores escolares",
            "Aumento o reducción del consumo de alimentos"
        ];

        const AFRONTAMIENTO = [
            "Habilidad asertiva (defender nuestras preferencias, ideas o sentimientos sin dañar a otros)",
            "Elaboración de un plan y ejecución de sus tareas",
            "Elogios a sí mismo",
            "La religiosidad (oraciones o asistencia a misa)",
            "Búsqueda de información sobre la situación",
            "Ventilación y confidencias (verbalización de la situación que preocupa)"
        ];

        const SCALE_LABELS = ["Nunca", "Rara vez", "Algunas veces", "Casi siempre", "Siempre"];

        function renderScaleItems(containerId, items, namePrefix, subheads) {
            const el = document.getElementById(containerId);
            let html = "";
            items.forEach((group, gi) => {
                if (subheads && subheads[gi]) {
                    html += `<div class="subhead">${subheads[gi]}</div>`;
                }
                const list = Array.isArray(group) ? group : [group];
                list.forEach((text, i) => {
                    const name = namePrefix + (gi + "_" + i);
                    html += `<div class="item">
                        <div class="item-q">${text}</div>
                        <div class="scale">`;
                    for (let v = 1; v <= 5; v++) {
                        html += `<label><input type="radio" name="${name}" value="${v}" required> ${SCALE_LABELS[v-1]}</label>`;
                    }
                    html += `</div></div>`;
                });
            });
            el.innerHTML = html;
        }

        // Render
        renderScaleItems("estresores", ESTRESORES, "e_");
        renderScaleItems("sintomas", [SINTOMAS_FISICOS, SINTOMAS_PSICO, SINTOMAS_COMP], "s_", [
            "Reacciones físicas", "Reacciones psicológicas", "Reacciones comportamentales"
        ]);
        renderScaleItems("afrontamiento", AFRONTAMIENTO, "a_");

        function toggleForm(show) {
            document.getElementById("restForm").style.display = show ? "block" : "none";
            document.getElementById("filtroNote").style.display = show ? "none" : "block";
            // Remove required from hidden fields when filter is No
            document.querySelectorAll("#restForm input[required]").forEach(inp => {
                if (!show) inp.removeAttribute("required");
                else inp.setAttribute("required", "required");
            });
        }

        function meanPercent(values) {
            // values are 1-5; transform to 0-4 then mean * 25
            if (!values.length) return null;
            const transformed = values.map(v => v - 1);
            const mean = transformed.reduce((a, b) => a + b, 0) / transformed.length;
            return Math.round(mean * 25 * 10) / 10;
        }

        function nivelLabel(pct) {
            if (pct <= 33) return { text: "Leve", cls: "nivel-leve" };
            if (pct <= 66) return { text: "Moderado", cls: "nivel-moderado" };
            return { text: "Profundo", cls: "nivel-profundo" };
        }

        function collectGroup(prefix, count) {
            const vals = [];
            document.querySelectorAll(`input[name^="${prefix}"]:checked`).forEach(inp => {
                vals.push(parseInt(inp.value, 10));
            });
            return vals;
        }

        async function submitSisco(e) {
            e.preventDefault();
            const codigo = document.getElementById("codigo").value.trim();
            if (!codigo) {
                alert("Ingresa tu código de participante.");
                return false;
            }
            const momento = document.getElementById("momento").value;
            const filtro = document.querySelector('input[name="filtro"]:checked')?.value;

            if (filtro === "no") {
                const record = {
                    codigo, momento, filtro: "no",
                    fecha: new Date().toISOString(),
                    nota: "Filtro negativo: no se aplica el resto del inventario"
                };
                const save = await saveRecord(record);
                showFilterNoResult(codigo, momento, save);
                return false;
            }

            const intensidad = parseInt(document.querySelector('input[name="intensidad"]:checked')?.value || "0", 10);
            const estVals = collectGroup("e_");
            const sinVals = collectGroup("s_");
            const afrVals = collectGroup("a_");

            // Validar que haya respuestas suficientes (al menos ~70% según el autor: 23 de 31 ≈)
            const totalAnswered = 1 + 1 + estVals.length + sinVals.length + afrVals.length; // filtro + intensidad + ...
            if (estVals.length < 6 || sinVals.length < 11 || afrVals.length < 4) {
                alert("Por favor responde todas las preguntas visibles antes de enviar.");
                return false;
            }

            const pctEst = meanPercent(estVals);
            const pctSin = meanPercent(sinVals);
            const pctAfr = meanPercent(afrVals);
            const allForGlobal = [...estVals, ...sinVals, ...afrVals];
            const pctGlobal = meanPercent(allForGlobal);
            const nivel = nivelLabel(pctGlobal);

            const record = {
                codigo,
                momento,
                filtro: "si",
                intensidad,
                estresores: estVals,
                sintomas: sinVals,
                afrontamiento: afrVals,
                pctEstresores: pctEst,
                pctSintomas: pctSin,
                pctAfrontamiento: pctAfr,
                pctGlobal,
                nivel: nivel.text,
                fecha: new Date().toISOString()
            };
            const save = await saveRecord(record);

            document.getElementById("resultMeta").textContent =
                `Código: ${codigo} · ${momento === "pre" ? "Pre-test" : "Post-test"} · ${new Date().toLocaleString("es-MX")}`;
            document.getElementById("rIntensidad").textContent = intensidad;
            document.getElementById("rEstresores").textContent = pctEst + "%";
            document.getElementById("rSintomas").textContent = pctSin + "%";
            document.getElementById("rAfront").textContent = pctAfr + "%";
            document.getElementById("rGlobal").textContent = pctGlobal + "%";
            const badge = document.getElementById("rNivel");
            badge.textContent = nivel.text;
            badge.className = "nivel-badge " + nivel.cls;
            document.getElementById("saveNote").textContent = save.server
                ? "Guardado en el servidor y en este navegador. Puedes aplicar el post-test con el mismo código."
                : "Servidor no disponible: guardado solo en este navegador (localStorage).";
            document.getElementById("resultBox").style.display = "block";
            document.getElementById("resultBox").scrollIntoView({ behavior: "smooth" });
            return false;
        }

        function showFilterNoResult(codigo, momento, save) {
            document.getElementById("resultMeta").textContent =
                `Código: ${codigo} · ${momento === "pre" ? "Pre-test" : "Post-test"} · Filtro: No reportó preocupación/nerviosismo`;
            document.getElementById("rIntensidad").textContent = "—";
            document.getElementById("rEstresores").textContent = "—";
            document.getElementById("rSintomas").textContent = "—";
            document.getElementById("rAfront").textContent = "—";
            document.getElementById("rGlobal").textContent = "N/A";
            const badge = document.getElementById("rNivel");
            badge.textContent = "No aplica";
            badge.className = "nivel-badge nivel-leve";
            document.getElementById("saveNote").textContent = (save && save.server)
                ? "Filtro guardado en el servidor."
                : "Respuesta de filtro guardada localmente.";
            document.getElementById("resultBox").style.display = "block";
            document.getElementById("resultBox").scrollIntoView({ behavior: "smooth" });
        }

        // API base: siempre mismo origen (el backend sirve la página y la API juntos,
        // tanto en localhost como en producción).
        const API_BASE = "";

        async function saveRecord(record) {
            // Siempre respaldo local
            const key = "relajatec_sisco";
            const prev = JSON.parse(localStorage.getItem(key) || "[]");
            prev.push(record);
            localStorage.setItem(key, JSON.stringify(prev));

            // Intentar guardar en el servidor
            try {
                const res = await fetch(API_BASE + "/api/sisco", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(record)
                });
                const data = await res.json();
                if (data.ok) {
                    return { server: true, record: data.record };
                }
                return { server: false, error: data.error };
            } catch (err) {
                console.warn("Servidor no disponible, solo localStorage:", err.message);
                return { server: false, offline: true };
            }
        }

        async function consultarCodigo() {
            const codigo = document.getElementById("codigo").value.trim();
            if (!codigo) {
                alert("Ingresa un código para consultar.");
                return;
            }
            try {
                const res = await fetch(API_BASE + "/api/sisco/" + encodeURIComponent(codigo));
                const data = await res.json();
                if (!data.ok) {
                    alert(data.error || "Error al consultar");
                    return;
                }
                let msg = "Historial de " + data.codigo + " (" + data.total + " registro(s))\n\n";
                if (data.pre) {
                    msg += "PRE: global " + (data.pre.pctGlobal ?? "N/A") + "% (" + (data.pre.nivel || "-") + ")\n";
                } else {
                    msg += "PRE: sin registro\n";
                }
                if (data.post) {
                    msg += "POST: global " + (data.post.pctGlobal ?? "N/A") + "% (" + (data.post.nivel || "-") + ")\n";
                } else {
                    msg += "POST: sin registro\n";
                }
                if (data.comparacion) {
                    msg += "\nCambio: " + data.comparacion.diferencia + " puntos";
                    msg += data.comparacion.mejoro ? " (mejoró ↓)" : " (subió o igual ↑)";
                }
                alert(msg);
            } catch (err) {
                alert("No se pudo conectar al servidor. ¿Está corriendo? (npm start en /server)");
            }
        }
    
